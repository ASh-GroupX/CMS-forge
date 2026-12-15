// Shared, framework-free helpers for internal-ticket department field values.
export type TicketCarOption = { id: string; brand: string; nameEn: string; nameAr: string };
export type TicketRootCauseOption = { id: string; nameEn: string; nameAr: string };
export type TicketReferenceOptions = { carModels: TicketCarOption[]; rootCauses: TicketRootCauseOption[] };
export const emptyReferenceOptions: TicketReferenceOptions = { carModels: [], rootCauses: [] };

export type TicketFieldType = 'TEXT' | 'NUMBER' | 'DROPDOWN' | 'DATE' | 'TEXTAREA' | 'CAR_MODEL' | 'ROOT_CAUSE';
export type TicketFieldDef = {
  id: string; nameEn: string; nameAr: string; fieldType: TicketFieldType; options: string[];
  isRequired: boolean; isActive: boolean; phoneDuplicateCheck?: boolean;
};

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export function isReferenceField(field: Pick<TicketFieldDef, 'fieldType'>) {
  return field.fieldType === 'CAR_MODEL' || field.fieldType === 'ROOT_CAUSE';
}

/** Saved reference values are snapshots ({ id, nameEn, ... }); forms edit them by id. */
export function toEditableValue(field: Pick<TicketFieldDef, 'fieldType'>, value: unknown): string {
  if (value === undefined || value === null) return '';
  if (isReferenceField(field)) return isRecord(value) && typeof value.id === 'string' ? value.id : '';
  return String(value);
}

export function formatTicketFieldValue(value: unknown, isAr: boolean, labels: { yes: string; no: string; none: string }): string {
  if (value === undefined || value === null || value === '') return labels.none;
  if (typeof value === 'boolean') return value ? labels.yes : labels.no;
  if (isRecord(value)) {
    const name = String((isAr ? value.nameAr : value.nameEn) ?? value.nameEn ?? '');
    return [typeof value.brand === 'string' ? value.brand : '', name].filter(Boolean).join(' ') || labels.none;
  }
  return String(value);
}

/** Fields shown on a ticket: active ones, plus retired ones that still hold a value. */
export function visibleTicketFields<T extends TicketFieldDef>(fields: T[], values: Record<string, unknown>) {
  return fields.filter((field) => field.isActive || (values[field.id] !== undefined && values[field.id] !== null && values[field.id] !== ''));
}

export function canEditTicketFields(principal: { roleCode?: string | undefined; departmentId?: string | null | undefined; permissions?: readonly string[] | undefined } | null | undefined, targetDepartmentId: string) {
  if (!principal) return false;
  if (principal.roleCode === 'ADMIN') return true;
  return Boolean(principal.departmentId && principal.departmentId === targetDepartmentId && principal.permissions?.includes('TICKET_VIEW_DEPARTMENT'));
}
