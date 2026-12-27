import { Prisma } from '@prisma/client';
import { AppException } from '../../core/http-kernel.js';
import { AuditService } from '../../core/audit.service.js';
import { canReadInternalTicket } from './internal-ticket-mentions.js';

type Principal = { userId: string; roleCode: string; departmentId?: string | null; permissions?: string[] };
type Tx = Prisma.TransactionClient;

export const REMINDER_PRESETS = ['ONE_HOUR', 'TWO_DAYS', 'ONE_WEEK'] as const;
export type ReminderPreset = (typeof REMINDER_PRESETS)[number];

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MAX_NOTE = 500;
const MAX_LIST = 200;
const MAX_FUTURE_DAYS = 365;
// Small tolerance so a time picked a moment ago by a slow client is not rejected.
const CLOCK_SKEW_MS = 60 * 1000;

const PRESET_OFFSET_MS: Record<ReminderPreset, number> = {
  ONE_HOUR: HOUR_MS,
  TWO_DAYS: 2 * DAY_MS,
  ONE_WEEK: 7 * DAY_MS,
};

export type ReminderInput = { preset?: unknown; remindAt?: unknown; note?: unknown };

/**
 * Turns a quick preset or an explicit date into the reminder time. Presets are computed on the server
 * clock so the reminder is correct even when the browser clock is wrong.
 */
export function resolveReminderTime(input: { preset?: unknown; remindAt?: unknown }, now: Date): Date {
  if (typeof input.preset === 'string') {
    if (!(REMINDER_PRESETS as readonly string[]).includes(input.preset)) {
      throw new AppException('VALIDATION_FAILED', 'Choose a reminder time from the list', 400);
    }
    return new Date(now.getTime() + PRESET_OFFSET_MS[input.preset as ReminderPreset]);
  }
  if (typeof input.remindAt === 'string') {
    const date = new Date(input.remindAt);
    if (Number.isNaN(date.getTime())) throw new AppException('VALIDATION_FAILED', 'The reminder date is not valid', 400);
    if (date.getTime() < now.getTime() - CLOCK_SKEW_MS) {
      throw new AppException('VALIDATION_FAILED', 'The reminder time must be in the future', 400);
    }
    if (date.getTime() > now.getTime() + MAX_FUTURE_DAYS * DAY_MS) {
      throw new AppException('VALIDATION_FAILED', `Reminders can be set up to ${MAX_FUTURE_DAYS} days ahead`, 400);
    }
    return date;
  }
  throw new AppException('VALIDATION_FAILED', 'Choose when to be reminded', 400);
}

function cleanNote(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new AppException('VALIDATION_FAILED', 'The reminder note is not valid', 400);
  const note = value.trim();
  if (note.length > MAX_NOTE) throw new AppException('VALIDATION_FAILED', 'The reminder note is too long', 400);
  return note || null;
}

/**
 * Creates a private reminder for the signed-in user. The user must be able to read the ticket,
 * so nobody can set reminders on tickets they cannot open.
 */
export async function createTicketReminder(tx: Tx, principal: Principal, ticketId: string, input: ReminderInput, now = new Date()) {
  const ticket = await tx.internalTicket.findUnique({
    where: { id: ticketId },
    select: {
      id: true, referenceNumber: true, title: true, status: true, requestedById: true,
      assignedEmployeeId: true, targetDepartmentId: true, requestedBy: { select: { departmentId: true } },
    },
  });
  if (!ticket) throw new AppException('TICKET_NOT_FOUND', 'Ticket not found', 404);
  if (!canReadInternalTicket(ticket, principal)) throw new AppException('RBAC_FORBIDDEN', 'Forbidden', 403);

  const remindAt = resolveReminderTime(input, now);
  const note = cleanNote(input.note);
  const reminder = await tx.ticketReminder.create({
    data: { ticketId: ticket.id, userId: principal.userId, remindAt, note },
    select: { id: true, ticketId: true, remindAt: true, note: true, status: true },
  });
  await auditReminder(tx, 'internal_ticket_reminder_created', principal.userId, reminder.id, { ticketId: ticket.id, remindAt: remindAt.toISOString() });
  return reminder;
}

/** Records the change in the caller's transaction. The private note text is never copied into the audit log. */
async function auditReminder(tx: Tx, action: string, userId: string, reminderId: string, metadata: Prisma.InputJsonObject) {
  await new AuditService(tx as any).record({ eventType: 'NOTIFICATION', action, actorId: userId, targetType: 'TICKET_REMINDER', targetId: reminderId, metadata }, tx);
}

/**
 * The signed-in user's open reminders. "due" means the time has arrived, so it belongs on the
 * Reminders page now; "upcoming" is still waiting.
 */
export async function listMyTicketReminders(tx: Tx, userId: string, now = new Date()) {
  const rows = await tx.ticketReminder.findMany({
    where: { userId, status: 'PENDING' },
    orderBy: { remindAt: 'asc' },
    take: MAX_LIST,
    select: {
      id: true, remindAt: true, note: true, createdAt: true,
      ticket: { select: { id: true, referenceNumber: true, title: true, status: true } },
    },
  });
  const due = rows.filter((row) => row.remindAt.getTime() <= now.getTime());
  const upcoming = rows.filter((row) => row.remindAt.getTime() > now.getTime());
  return { dueCount: due.length, due, upcoming };
}

async function findOwnReminder(tx: Tx, userId: string, reminderId: string) {
  const reminder = await tx.ticketReminder.findFirst({ where: { id: reminderId, userId, status: 'PENDING' } });
  if (!reminder) throw new AppException('REMINDER_NOT_FOUND', 'Reminder not found', 404);
  return reminder;
}

/** Marks one of the user's own reminders as done. Only the owner can change it. */
export async function completeTicketReminder(tx: Tx, userId: string, reminderId: string, now = new Date()) {
  const reminder = await findOwnReminder(tx, userId, reminderId);
  const updated = await tx.ticketReminder.update({
    where: { id: reminderId },
    data: { status: 'DONE', completedAt: now },
    select: { id: true, status: true, completedAt: true },
  });
  await auditReminder(tx, 'internal_ticket_reminder_done', userId, reminderId, { ticketId: reminder.ticketId });
  return updated;
}

/** Removes one of the user's own reminders without marking it done. */
export async function cancelTicketReminder(tx: Tx, userId: string, reminderId: string) {
  const reminder = await findOwnReminder(tx, userId, reminderId);
  const updated = await tx.ticketReminder.update({
    where: { id: reminderId },
    data: { status: 'CANCELLED' },
    select: { id: true, status: true },
  });
  await auditReminder(tx, 'internal_ticket_reminder_cancelled', userId, reminderId, { ticketId: reminder.ticketId });
  return updated;
}
