import assert from 'node:assert/strict';
import test from 'node:test';
import { AppException } from '../../core/http-kernel.js';
import { closeTicketWithoutCompletion } from './internal-ticket-close.js';
import { InternalTicketsService } from './internal-tickets.service.js';

const TARGET = 'dept-service';
const REQUESTER = 'dept-care';
const manager = { userId: 'mgr-1', roleCode: 'INTERNAL_MANAGER', departmentId: TARGET, permissions: ['TICKET_VIEW_DEPARTMENT'] };
const requesterManager = { userId: 'mgr-2', roleCode: 'INTERNAL_MANAGER', departmentId: REQUESTER, permissions: ['TICKET_VIEW_DEPARTMENT'] };
const officer = { userId: 'off-1', roleCode: 'INTERNAL_OFFICER', departmentId: TARGET, permissions: [] as string[] };
const outsider = { userId: 'mgr-9', roleCode: 'INTERNAL_MANAGER', departmentId: 'dept-other', permissions: ['TICKET_VIEW_DEPARTMENT'] };
const admin = { userId: 'admin-1', roleCode: 'ADMIN', departmentId: null, permissions: [] as string[] };

const reasons: Record<string, any> = {
  'cr-failed': { id: 'cr-failed', departmentId: TARGET, reasonEn: 'Request failed', reasonAr: 'فشل الطلب', isActive: true },
  'cr-care': { id: 'cr-care', departmentId: REQUESTER, reasonEn: 'Customer cancelled', reasonAr: 'ألغى العميل', isActive: true },
  'cr-old': { id: 'cr-old', departmentId: TARGET, reasonEn: 'Old', reasonAr: 'قديم', isActive: false },
  'cr-other': { id: 'cr-other', departmentId: 'dept-other', reasonEn: 'Other dept', reasonAr: 'قسم آخر', isActive: true },
};

function fakeTx(status = 'IN_PROGRESS', rule: any = null) {
  const writes = { updates: [] as any[], activities: [] as any[], audits: [] as any[] };
  const ticket = { id: 't-1', status, targetDepartmentId: TARGET, requestedById: 'creator-1', requestedBy: { departmentId: REQUESTER } };
  const tx: any = {
    internalTicket: {
      findUnique: async ({ where }: any) => (where.id === ticket.id ? ticket : null),
      update: async ({ data }: any) => { writes.updates.push(data); return { ...ticket, ...data }; },
    },
    userTicketRule: { findUnique: async () => rule },
    ticketCloseReason: { findUnique: async ({ where }: any) => reasons[where.id] ?? null },
    ticketActivity: { create: async ({ data }: any) => { writes.activities.push(data); } },
    auditLog: { create: async ({ data }: any) => { writes.audits.push(data); } },
  };
  return { tx, writes };
}
const rejectsWith = (code: string) => (error: any) => error instanceof AppException && error.code === code;

test('target department manager closes a failed ticket: CLOSED status, reason, activity and audit together', async () => {
  const { tx, writes } = fakeTx('WAITING');
  const result = await closeTicketWithoutCompletion(tx, manager, 't-1', { closeReasonId: 'cr-failed', closeDetails: '  Part is discontinued  ' });
  assert.equal(result.status, 'CLOSED');
  assert.equal(writes.updates.length, 1);
  assert.equal(writes.updates[0].status, 'CLOSED');
  assert.equal(writes.updates[0].closeReasonId, 'cr-failed');
  assert.equal(writes.updates[0].closeDetails, 'Part is discontinued');
  assert.ok(writes.updates[0].closedAt instanceof Date);
  assert.equal(writes.activities[0].action, 'CLOSED_NOT_COMPLETED');
  assert.equal(writes.activities[0].details.previousStatus, 'WAITING');
  assert.equal(writes.activities[0].details.reasonEn, 'Request failed');
  assert.equal(writes.audits.length, 1);
  assert.equal(writes.audits[0].action, 'internal_ticket_closed_not_completed');
  assert.equal(writes.audits[0].actorId, 'mgr-1');
});

test('requesting department manager and admin may close, using either department reason list', async () => {
  const care = fakeTx('RESOLVED');
  await closeTicketWithoutCompletion(care.tx, requesterManager, 't-1', { closeReasonId: 'cr-care' });
  assert.equal(care.writes.updates[0].closeDetails, null);
  const byAdmin = fakeTx('NEW');
  await closeTicketWithoutCompletion(byAdmin.tx, admin, 't-1', { closeReasonId: 'cr-failed' });
  assert.equal(byAdmin.writes.updates[0].status, 'CLOSED');
});

test('officers, other departments and managers with the close rule turned off are denied without writes', async () => {
  for (const [principal, rule] of [[officer, null], [outsider, null], [manager, { canCloseDirectly: false }]] as const) {
    const { tx, writes } = fakeTx('IN_PROGRESS', rule);
    await assert.rejects(closeTicketWithoutCompletion(tx, principal as any, 't-1', { closeReasonId: 'cr-failed' }), rejectsWith('RBAC_FORBIDDEN'));
    assert.equal(writes.updates.length + writes.activities.length + writes.audits.length, 0);
  }
});

test('closed and pending-approval tickets cannot be closed again', async () => {
  for (const status of ['CLOSED', 'PENDING_APPROVAL']) {
    const { tx, writes } = fakeTx(status);
    await assert.rejects(closeTicketWithoutCompletion(tx, manager, 't-1', { closeReasonId: 'cr-failed' }), rejectsWith('TICKET_NOT_CLOSABLE'));
    assert.equal(writes.updates.length, 0);
  }
});

test('a reason is required and must be an active reason of the handling or requesting department', async () => {
  for (const closeReasonId of [undefined, '', 'cr-old', 'cr-other', 'missing']) {
    const { tx, writes } = fakeTx();
    await assert.rejects(closeTicketWithoutCompletion(tx, manager, 't-1', { closeReasonId }), rejectsWith('VALIDATION_FAILED'));
    assert.equal(writes.updates.length, 0);
  }
  const { tx } = fakeTx();
  await assert.rejects(closeTicketWithoutCompletion(tx, manager, 'missing', { closeReasonId: 'cr-failed' }), rejectsWith('TICKET_NOT_FOUND'));
});

test('reopening a ticket closed without completion clears its close reason', async () => {
  let updateData: any;
  const tx = {
    internalTicket: {
      findUnique: async () => ({ id: 't-1', status: 'CLOSED', assignedEmployeeId: null, targetDepartmentId: TARGET, requestedById: 'creator-1', requestedBy: { departmentId: REQUESTER } }),
      update: async ({ data }: any) => { updateData = data; return { id: 't-1', status: data.status }; },
    },
    userTicketRule: { findUnique: async () => null },
    ticketActivity: { create: async () => ({}) },
  };
  const service = new InternalTicketsService({ transaction: async (work: any) => work(tx) } as any, null as any, null as any);
  await service.reopen('t-1', 'mgr-1', manager);
  assert.equal(updateData.closeReasonId, null);
  assert.equal(updateData.closeDetails, null);
});

test('deleting a close reason already used by a ticket hides it instead of removing it', async () => {
  const calls: string[] = [];
  const tx = (used: number) => ({
    internalTicket: { count: async () => used },
    ticketCloseReason: {
      update: async ({ data }: any) => { calls.push(`hide:${data.isActive}`); },
      delete: async () => { calls.push('delete'); },
    },
  });
  const make = (used: number) => new InternalTicketsService({ transaction: async (work: any) => work(tx(used)) } as any, null as any, null as any);
  await make(2).deleteSettingsReason('close', 'cr-failed', admin);
  await make(0).deleteSettingsReason('close', 'cr-failed', admin);
  assert.deepEqual(calls, ['hide:false', 'delete']);
  await assert.rejects(make(0).deleteSettingsReason('close', 'cr-failed', manager));
});
