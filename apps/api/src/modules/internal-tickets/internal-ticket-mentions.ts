import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../core/http-kernel.js';
import type { AuditService } from '../../core/audit.service.js';
import type { CommunicationActor, CommunicationGroupsService, ResolvedMention, StaffAccessRule } from '../communication-groups/communication-groups.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';

export type TicketReadScope = { id: string; requestedById: string; assignedEmployeeId: string | null; targetDepartmentId: string; status: string; requestedBy?: { departmentId?: string | null; branchId?: string | null }; targetDepartment?: { branchId?: string | null } };
export type TicketReader = { userId: string; roleCode?: string | undefined; departmentId?: string | null | undefined };

export function canReadInternalTicket(ticket: TicketReadScope, principal: TicketReader): boolean {
  if (!principal.userId || !principal.roleCode || principal.roleCode === 'CUSTOMER_PORTAL') return false;
  if (principal.roleCode === 'ADMIN') return true;
  const requester = ticket.requestedById === principal.userId;
  const assigned = ticket.assignedEmployeeId === principal.userId;
  const targetDepartment = Boolean(principal.departmentId && ticket.targetDepartmentId === principal.departmentId);
  const team = targetDepartment && !ticket.assignedEmployeeId && ['ASSIGNED', 'IN_PROGRESS', 'WAITING', 'RESOLVED'].includes(ticket.status);
  if (principal.roleCode === 'INTERNAL_OFFICER' && !requester && !assigned && !team) return false;
  return targetDepartment || requester || assigned || Boolean(principal.departmentId && principal.departmentId === ticket.requestedBy?.departmentId);
}

export async function ticketMentionTargets(groups: CommunicationGroupsService, ticket: TicketReadScope, actor: CommunicationActor & TicketReader, query: string) {
  assertReader(ticket, actor);
  const canMention = mentionRule(ticket);
  const data = await groups.peopleWithAccess(query, (person) => person.userId !== actor.userId && canMention(person));
  return { ...data, currentWatchers: [], capabilities: { canComment: true, canManage: false, canManageWatchers: false } };
}

export async function resolveTicketMentions(groups: CommunicationGroupsService | undefined, ticket: TicketReadScope, actor: CommunicationActor & TicketReader, ids: string[]): Promise<ResolvedMention[]> {
  assertReader(ticket, actor);
  if (!Array.isArray(ids)) throw new AppException('VALIDATION_FAILED', 'Invalid mention recipients', HttpStatus.BAD_REQUEST);
  if (!ids.length) return [];
  if (!groups) throw forbidden();
  if (ids.length > 20 || ids.some((id) => typeof id !== 'string' || !id.trim())) throw new AppException('VALIDATION_FAILED', 'Invalid mention recipients', HttpStatus.BAD_REQUEST);
  // The sender is dropped rather than refused, so self-mentions stay harmless.
  return groups.resolvePeopleWithAccess(actor, ids, mentionRule(ticket));
}

export async function notifyTicketMentions(notifications: NotificationsService | undefined, ticketId: string, noteId: string, mentions: ResolvedMention[], referenceNumber = ticketId) {
  if (!notifications) return;
  await Promise.all(mentions.map(async (person) => {
    const payload = { href: `/internal-tickets/${encodeURIComponent(ticketId)}`, referenceNumber, title: 'تمت الإشارة إليك في تذكرة / You were mentioned in a ticket', message: 'افتح النظام لعرض الملاحظة. / Open the system to view the note.' };
    await notifications.queueInternal({ recipientUserId: person.userId, templateCode: 'internal_ticket.mention', locale: 'ar', idempotencyKey: `internal-ticket:mention:${noteId}:${person.userId}`, payload });
    if (person.email) await notifications.queueInternal({ recipientUserId: person.userId, channel: 'EMAIL', templateCode: 'internal_ticket.mention', locale: 'ar', idempotencyKey: `internal-ticket:mention-email:${noteId}:${person.userId}`, payload: { ...payload, to: person.email, subject: payload.title, textBody: payload.message, htmlBody: payload.message } });
  }));
}

export function mentionSnapshot(mentions: ResolvedMention[]) { return mentions.map(({ userId, nameEn, nameAr }) => ({ userId, name: nameEn, nameAr })); }
export function ticketMentionBranch(ticket: TicketReadScope) { return ticket.targetDepartment?.branchId ?? ticket.requestedBy?.branchId ?? null; }
export async function auditTicketMentionDenied(audit: AuditService | undefined, ticketId: string, actorId: string, error: unknown) {
  if (audit && error instanceof AppException && ['RBAC_FORBIDDEN', 'COLLABORATION_TARGET_FORBIDDEN'].includes(error.code)) await audit.record({ eventType: 'SECURITY', action: 'internal_ticket_collaboration_denied', actorId, targetType: 'INTERNAL_TICKET', targetId: ticketId, metadata: { code: error.code } });
}
/**
 * Whoever may open the ticket may be mentioned. Tickets are shared by department, so the requester's branch
 * must not narrow this. Only a department that itself belongs to a branch keeps out its other-branch members.
 */
function mentionRule(ticket: TicketReadScope): StaffAccessRule {
  const departmentBranch = ticket.targetDepartment?.branchId;
  return (person) => {
    if (!canReadInternalTicket(ticket, person)) return false;
    const viaDepartment = person.roleCode !== 'ADMIN' && person.departmentId === ticket.targetDepartmentId && ![ticket.requestedById, ticket.assignedEmployeeId].includes(person.userId);
    return !viaDepartment || !departmentBranch || !person.branchId || person.branchId === departmentBranch;
  };
}
function assertReader(ticket: TicketReadScope, actor: TicketReader) { if (!canReadInternalTicket(ticket, actor)) throw forbidden(); }
function forbidden() { return new AppException('COLLABORATION_TARGET_FORBIDDEN', 'Ticket collaboration is not available', HttpStatus.FORBIDDEN); }
