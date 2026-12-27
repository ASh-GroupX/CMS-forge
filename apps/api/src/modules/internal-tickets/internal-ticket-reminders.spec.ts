import assert from 'node:assert/strict';
import test from 'node:test';
import { AppException } from '../../core/http-kernel.js';
import {
  cancelTicketReminder,
  completeTicketReminder,
  createTicketReminder,
  listMyTicketReminders,
  resolveReminderTime,
} from './internal-ticket-reminders.js';

const NOW = new Date('2026-12-27T10:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const officer = { userId: 'officer-1', roleCode: 'INTERNAL_OFFICER', departmentId: 'department-1', permissions: [] };
const outsider = { userId: 'officer-9', roleCode: 'INTERNAL_OFFICER', departmentId: 'department-9', permissions: [] };

const ticket = {
  id: 'ticket-1', referenceNumber: 'TKT-1', title: 'Printer', status: 'IN_PROGRESS', requestedById: 'manager-1',
  assignedEmployeeId: 'officer-1', targetDepartmentId: 'department-1', requestedBy: { departmentId: 'department-1' },
};

function fakeTx(overrides: Record<string, unknown> = {}) {
  const created: any[] = [];
  const audits: any[] = [];
  const tx: any = {
    internalTicket: { findUnique: async () => ticket },
    auditLog: { create: async ({ data }: any) => { audits.push(data); return data; } },
    ticketReminder: {
      create: async ({ data }: any) => { created.push(data); return { id: 'reminder-1', ...data }; },
      findMany: async () => [],
      findFirst: async () => null,
      update: async ({ data, where }: any) => ({ id: where.id, ...data }),
    },
    ...overrides,
  };
  return { tx, created, audits };
}

test('quick presets are computed on the server clock', () => {
  assert.equal(resolveReminderTime({ preset: 'ONE_HOUR' }, NOW).getTime(), NOW.getTime() + HOUR);
  assert.equal(resolveReminderTime({ preset: 'TWO_DAYS' }, NOW).getTime(), NOW.getTime() + 2 * DAY);
  assert.equal(resolveReminderTime({ preset: 'ONE_WEEK' }, NOW).getTime(), NOW.getTime() + 7 * DAY);
});

test('an unknown preset is rejected', () => {
  assert.throws(() => resolveReminderTime({ preset: 'ONE_MONTH' }, NOW), (error: any) => error instanceof AppException && error.code === 'VALIDATION_FAILED');
});

test('an explicit date must be in the future and within a year', () => {
  const later = new Date(NOW.getTime() + 3 * DAY).toISOString();
  assert.equal(resolveReminderTime({ remindAt: later }, NOW).toISOString(), later);
  assert.throws(() => resolveReminderTime({ remindAt: new Date(NOW.getTime() - 2 * HOUR).toISOString() }, NOW), (error: any) => error?.code === 'VALIDATION_FAILED');
  assert.throws(() => resolveReminderTime({ remindAt: new Date(NOW.getTime() + 400 * DAY).toISOString() }, NOW), (error: any) => error?.code === 'VALIDATION_FAILED');
  assert.throws(() => resolveReminderTime({ remindAt: 'not a date' }, NOW), (error: any) => error?.code === 'VALIDATION_FAILED');
});

test('a reminder needs either a preset or a date', () => {
  assert.throws(() => resolveReminderTime({}, NOW), (error: any) => error?.code === 'VALIDATION_FAILED');
});

test('the owner of a readable ticket can set a reminder for themselves', async () => {
  const { tx, created, audits } = fakeTx();
  await createTicketReminder(tx, officer, 'ticket-1', { preset: 'ONE_HOUR', note: '  call customer  ' }, NOW);
  assert.equal(created[0].userId, 'officer-1');
  assert.equal(created[0].ticketId, 'ticket-1');
  assert.equal(created[0].note, 'call customer');
  assert.equal(created[0].remindAt.getTime(), NOW.getTime() + HOUR);
  assert.equal(audits.length, 1);
  assert.equal(audits[0].action, 'internal_ticket_reminder_created');
  assert.ok(!JSON.stringify(audits[0]).includes('call customer'), 'the private note must not reach the audit log');
});

test('a user who cannot read the ticket cannot set a reminder on it', async () => {
  const { tx, created } = fakeTx();
  await assert.rejects(
    createTicketReminder(tx, outsider, 'ticket-1', { preset: 'ONE_HOUR' }, NOW),
    (error: any) => error instanceof AppException && error.code === 'RBAC_FORBIDDEN',
  );
  assert.equal(created.length, 0);
});

test('listing splits reminders into due now and upcoming, and only asks for pending rows', async () => {
  let where: any;
  const rows = [
    { id: 'a', remindAt: new Date(NOW.getTime() - HOUR), note: null, createdAt: NOW, ticket },
    { id: 'b', remindAt: new Date(NOW.getTime() + DAY), note: null, createdAt: NOW, ticket },
  ];
  const tx: any = { ticketReminder: { findMany: async (query: any) => { where = query.where; return rows; } } };
  const result = await listMyTicketReminders(tx, 'officer-1', NOW);
  assert.deepEqual(where, { userId: 'officer-1', status: 'PENDING' });
  assert.equal(result.dueCount, 1);
  assert.deepEqual(result.due.map((row) => row.id), ['a']);
  assert.deepEqual(result.upcoming.map((row) => row.id), ['b']);
});

test('a user can only mark their own reminder done', async () => {
  const { tx } = fakeTx();
  await assert.rejects(
    completeTicketReminder(tx, 'officer-9', 'reminder-1', NOW),
    (error: any) => error instanceof AppException && error.code === 'REMINDER_NOT_FOUND',
  );
});

test('marking done and removing change only the reminder status and are audited', async () => {
  const updates: any[] = [];
  const audits: string[] = [];
  let where: any;
  const own = { id: 'reminder-1', userId: 'officer-1', ticketId: 'ticket-1', status: 'PENDING' };
  const tx: any = {
    auditLog: { create: async ({ data }: any) => { audits.push(data.action); return data; } },
    ticketReminder: {
      findFirst: async (query: any) => { where = query.where; return own; },
      update: async ({ data }: any) => { updates.push(data); return { id: 'reminder-1', ...data }; },
    },
  };
  const done = await completeTicketReminder(tx, 'officer-1', 'reminder-1', NOW);
  assert.equal(done.status, 'DONE');
  assert.equal(updates[0].completedAt.getTime(), NOW.getTime());
  const removed = await cancelTicketReminder(tx, 'officer-1', 'reminder-1');
  assert.equal(removed.status, 'CANCELLED');
  assert.deepEqual(where, { id: 'reminder-1', userId: 'officer-1', status: 'PENDING' });
  assert.deepEqual(audits, ['internal_ticket_reminder_done', 'internal_ticket_reminder_cancelled']);
});
