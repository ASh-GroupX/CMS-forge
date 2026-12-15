export type TicketCloseReason = { id: string; departmentId: string; reasonEn: string; reasonAr: string };

/** Close reasons of the handling department, falling back to the requesting department's list. */
export function closeReasonsFor(reasons: TicketCloseReason[] | undefined, targetDepartmentId?: string | null, requesterDepartmentId?: string | null): TicketCloseReason[] {
  const all = reasons ?? [];
  const target = all.filter((reason) => reason.departmentId === targetDepartmentId);
  return target.length > 0 ? target : all.filter((reason) => reason.departmentId === requesterDepartmentId);
}
