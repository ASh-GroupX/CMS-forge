import { Prisma } from '@prisma/client';
import { AppException } from '../../core/http-kernel.js';
import { AuditService } from '../../core/audit.service.js';

type Principal = { userId: string; roleCode: string; departmentId?: string | null; permissions?: string[] };
type Tx = Prisma.TransactionClient;

/** Statuses a ticket can be closed from without completing it. CLOSED and PENDING_APPROVAL are excluded. */
export const CLOSABLE_TICKET_STATUSES = ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'WAITING', 'RESOLVED', 'REJECTED'] as const;
const MAX_CLOSE_DETAILS = 2000;

export type CloseTicketInput = { closeReasonId?: unknown; closeDetails?: unknown };

/**
 * Closes a ticket that ended without success (e.g. the request failed). The ticket gets the normal
 * CLOSED status, so it leaves every active queue exactly like an approved ticket, and the admin-managed
 * close reason marks it as "closed, not completed". Approved tickets never carry a close reason.
 */
export async function closeTicketWithoutCompletion(tx: Tx, principal: Principal, ticketId: string, input: CloseTicketInput) {
  const closeReasonId = typeof input?.closeReasonId === 'string' ? input.closeReasonId.trim() : '';
  const closeDetails = typeof input?.closeDetails === 'string' ? input.closeDetails.trim() : '';
  if (!closeReasonId) throw new AppException('VALIDATION_FAILED', 'A close reason is required', 400);
  if (closeDetails.length > MAX_CLOSE_DETAILS) throw new AppException('VALIDATION_FAILED', 'Close details are too long', 400);

  const ticket = await tx.internalTicket.findUnique({
    where: { id: ticketId },
    select: { id: true, status: true, targetDepartmentId: true, requestedById: true, requestedBy: { select: { departmentId: true } } },
  });
  if (!ticket) throw new AppException('TICKET_NOT_FOUND', 'Ticket not found', 404);
  if (!(CLOSABLE_TICKET_STATUSES as readonly string[]).includes(ticket.status)) {
    throw new AppException('TICKET_NOT_CLOSABLE', 'This ticket cannot be closed in its current status', 409);
  }

  const requesterDepartmentId = ticket.requestedBy?.departmentId ?? null;
  if (principal.roleCode !== 'ADMIN') {
    const isManager = Boolean(principal.permissions?.includes('TICKET_VIEW_DEPARTMENT'));
    const isTargetDept = Boolean(principal.departmentId && principal.departmentId === ticket.targetDepartmentId);
    const isRequester = principal.userId === ticket.requestedById || Boolean(principal.departmentId && principal.departmentId === requesterDepartmentId);
    if (!isManager || (!isTargetDept && !isRequester)) {
      throw new AppException('RBAC_FORBIDDEN', 'Only the handling or requesting department manager can close this ticket', 403);
    }
    const rule = await tx.userTicketRule.findUnique({ where: { userId: principal.userId } });
    if (rule && !rule.canCloseDirectly) throw new AppException('RBAC_FORBIDDEN', 'You are not permitted to close tickets', 403);
  }

  const reason = await tx.ticketCloseReason.findUnique({ where: { id: closeReasonId } });
  const allowedDepartments = [ticket.targetDepartmentId, requesterDepartmentId].filter(Boolean);
  if (!reason || !reason.isActive || !allowedDepartments.includes(reason.departmentId)) {
    throw new AppException('VALIDATION_FAILED', 'Choose a close reason from the list', 400);
  }

  const updated = await tx.internalTicket.update({
    where: { id: ticket.id },
    data: { status: 'CLOSED', closedAt: new Date(), closeReasonId: reason.id, closeDetails: closeDetails || null },
  });
  await tx.ticketActivity.create({
    data: {
      ticketId: ticket.id,
      actorId: principal.userId,
      action: 'CLOSED_NOT_COMPLETED',
      details: { previousStatus: ticket.status, closeReasonId: reason.id, reasonEn: reason.reasonEn, reasonAr: reason.reasonAr, details: closeDetails || null },
    },
  });
  await new AuditService(tx as any).record({ eventType: 'WORKFLOW', action: 'internal_ticket_closed_not_completed', actorId: principal.userId,
    targetType: 'INTERNAL_TICKET', targetId: ticket.id, metadata: { previousStatus: ticket.status, closeReasonId: reason.id } }, tx);
  return updated;
}
