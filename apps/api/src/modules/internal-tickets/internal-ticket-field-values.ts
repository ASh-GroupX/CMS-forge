import { Prisma } from '@prisma/client';
import { AppException } from '../../core/http-kernel.js';
import { AuditService } from '../../core/audit.service.js';
import { normalizeTicketPhone, phoneMatches } from './internal-ticket-phone-rule.js';

// Department custom fields whose choices come from the CRM complaint lists, so the
// ticket form and the complaint form always offer the same cars and root causes.
export const REFERENCE_FIELD_TYPES = ['CAR_MODEL', 'ROOT_CAUSE'] as const;
export type CarValue = { id: string; brand: string; nameEn: string; nameAr: string };
export type RootCauseValue = { id: string; nameEn: string; nameAr: string };
type FieldDef = { id: string; nameEn: string; fieldType: string; options: string[]; isRequired: boolean; phoneDuplicateCheck: boolean };
type Principal = { userId: string; roleCode: string; departmentId?: string | null; permissions?: string[] };
type Tx = Prisma.TransactionClient;

const invalid = (field: FieldDef, message = 'has an invalid value') => new AppException('VALIDATION_FAILED', `Field "${field.nameEn}" ${message}`, 400);
const isEmpty = (value: unknown) => value === undefined || value === null || (typeof value === 'string' && !value.trim());
const choiceId = (value: unknown) => typeof value === 'string' ? value.trim() : (value && typeof value === 'object' && typeof (value as { id?: unknown }).id === 'string' ? (value as { id: string }).id : null);

export async function loadReferenceOptions(tx: Tx, fields: { fieldType: string }[]) {
  const types = new Set(fields.map(field => field.fieldType));
  const [carModels, rootCauses] = await Promise.all([
    types.has('CAR_MODEL') ? tx.serviceCarModel.findMany({ where: { isActive: true }, orderBy: [{ brand: 'asc' }, { nameEn: 'asc' }], select: { id: true, brand: true, nameEn: true, nameAr: true } }) : [],
    types.has('ROOT_CAUSE') ? tx.complaintRootCause.findMany({ where: { isActive: true }, orderBy: [{ order: 'asc' }, { nameEn: 'asc' }], select: { id: true, nameEn: true, nameAr: true } }) : [],
  ]);
  return { carModels, rootCauses };
}

/** Resolves CAR_MODEL / ROOT_CAUSE choices (sent as list ids) into readable snapshots; empty values are dropped. */
export async function resolveReferenceValues(tx: Tx, fields: FieldDef[], values: Record<string, unknown>) {
  const resolved = { ...values };
  const reference = fields.filter(field => (REFERENCE_FIELD_TYPES as readonly string[]).includes(field.fieldType));
  if (!reference.length) return resolved;
  const options = await loadReferenceOptions(tx, reference);
  for (const field of reference) {
    if (isEmpty(resolved[field.id])) { delete resolved[field.id]; continue; }
    const id = choiceId(resolved[field.id]);
    const list: Array<CarValue | RootCauseValue> = field.fieldType === 'CAR_MODEL' ? options.carModels : options.rootCauses;
    const match = id ? list.find(item => item.id === id) : undefined;
    if (!match) throw invalid(field, 'must be chosen from the list');
    resolved[field.id] = { ...match };
  }
  return resolved;
}

function normalizeBasicValue(field: FieldDef, value: unknown) {
  if (field.fieldType === 'NUMBER') {
    const number = typeof value === 'number' ? value : Number(String(value).trim());
    if (!Number.isFinite(number)) throw invalid(field, 'must be a number');
    return number;
  }
  if (typeof value !== 'string') throw invalid(field);
  const text = value.trim();
  if (text.length > 2000) throw invalid(field, 'is too long');
  if (field.fieldType === 'DATE' && !/^\d{4}-\d{2}-\d{2}$/.test(text)) throw invalid(field, 'must be a date');
  if (field.fieldType === 'DROPDOWN' && !field.options.includes(text)) throw invalid(field, 'must be chosen from the list');
  return text;
}

export function canEditTicketFields(principal: Principal, ticket: { targetDepartmentId: string }) {
  if (principal.roleCode === 'ADMIN') return true;
  return Boolean(principal.departmentId && principal.departmentId === ticket.targetDepartmentId && principal.permissions?.includes('TICKET_VIEW_DEPARTMENT'));
}

/**
 * Lets the receiving department's managers (and admins) correct or complete the department
 * fields on any ticket, e.g. after calling the customer, including the customer phone number.
 */
export async function updateTicketFieldValues(tx: Tx, principal: Principal, ticketId: string, input: unknown, acknowledgedPhoneFields: unknown = []) {
  const acknowledged = Array.isArray(acknowledgedPhoneFields) ? acknowledgedPhoneFields.filter((id): id is string => typeof id === 'string') : [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new AppException('VALIDATION_FAILED', 'Field values are required', 400);
  const ticket = await tx.internalTicket.findUnique({ where: { id: ticketId }, select: { id: true, targetDepartmentId: true, customFields: true } });
  if (!ticket) throw new AppException('TICKET_NOT_FOUND', 'Ticket not found', 404);
  if (!canEditTicketFields(principal, ticket)) throw new AppException('RBAC_FORBIDDEN', 'Only the receiving department managers can edit these details', 403);
  const fields = await tx.departmentTicketCustomField.findMany({ where: { departmentId: ticket.targetDepartmentId, isActive: true } });
  const byId = new Map(fields.map(field => [field.id, field]));
  const submitted = input as Record<string, unknown>;
  for (const id of Object.keys(submitted)) {
    const field = byId.get(id);
    if (!field) throw new AppException('VALIDATION_FAILED', 'Unknown ticket field', 400);
  }
  const editable = fields.filter(field => field.id in submitted);
  const resolved = await resolveReferenceValues(tx, editable, submitted);
  const before = ticket.customFields && typeof ticket.customFields === 'object' && !Array.isArray(ticket.customFields) ? ticket.customFields as Record<string, unknown> : {};
  const next: Record<string, unknown> = { ...before };
  const changes: { fieldId: string; from: unknown; to: unknown }[] = [];
  for (const field of editable) {
    let value: unknown = resolved[field.id];
    if (isEmpty(value)) value = undefined;
    else if (field.phoneDuplicateCheck) value = normalizeTicketPhone(value);
    else if (!(REFERENCE_FIELD_TYPES as readonly string[]).includes(field.fieldType)) value = normalizeBasicValue(field, value);
    if (value === undefined && field.isRequired) throw invalid(field, 'is required');
    if (JSON.stringify(before[field.id] ?? null) === JSON.stringify(value ?? null)) continue;
    changes.push({ fieldId: field.id, from: before[field.id] ?? null, to: value ?? null });
    if (value === undefined) delete next[field.id]; else next[field.id] = value;
  }
  if (!changes.length) return { id: ticket.id, customFields: before, changed: 0 };
  // Same rule as ticket creation: a number already on another ticket the editor can see needs an explicit
  // "different problem" confirmation. Stable lock order serializes concurrent creates and edits.
  const phoneChanges = changes.filter(item => byId.get(item.fieldId)?.phoneDuplicateCheck && item.to !== null);
  for (const phone of [...new Set(phoneChanges.map(item => String(item.to)))].sort()) {
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${phone}))`;
    const needsConfirmation = phoneChanges.some(item => String(item.to) === phone && !acknowledged.includes(item.fieldId));
    if (needsConfirmation && (await phoneMatches(tx, phone, principal)).some(match => match.id !== ticket.id)) {
      throw new AppException('DUPLICATE_CUSTOMER_PHONE', 'This phone is already used. Review the existing ticket or explicitly choose a different problem.', 409);
    }
  }
  // Keep the phone lookup index in step so later duplicate checks find the corrected number.
  for (const change of changes.filter(item => byId.get(item.fieldId)?.phoneDuplicateCheck)) {
    const key = { ticketId_fieldId: { ticketId: ticket.id, fieldId: change.fieldId } };
    if (change.to === null) await tx.ticketCustomerPhone.deleteMany({ where: { ticketId: ticket.id, fieldId: change.fieldId } });
    else await tx.ticketCustomerPhone.upsert({ where: key, create: { ticketId: ticket.id, fieldId: change.fieldId, phone: String(change.to) }, update: { phone: String(change.to) } });
  }
  const updated = await tx.internalTicket.update({ where: { id: ticket.id }, data: { customFields: next as Prisma.InputJsonValue }, select: { id: true, customFields: true } });
  const details = { changes: changes.map(change => ({ ...change, field: byId.get(change.fieldId)?.nameEn })),
    acknowledgedPhoneFields: phoneChanges.map(item => item.fieldId).filter(id => acknowledged.includes(id)) } as Prisma.InputJsonValue;
  await tx.ticketActivity.create({ data: { ticketId: ticket.id, actorId: principal.userId, action: 'CUSTOM_FIELDS_UPDATED', details } });
  await new AuditService(tx as any).record({ eventType: 'WORKFLOW', action: 'internal_ticket_fields_update', actorId: principal.userId,
    targetType: 'INTERNAL_TICKET', targetId: ticket.id, metadata: { fieldIds: changes.map(change => change.fieldId) } }, tx);
  return { ...updated, changed: changes.length };
}
