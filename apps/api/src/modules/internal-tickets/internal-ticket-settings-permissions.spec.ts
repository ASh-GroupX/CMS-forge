import assert from 'node:assert/strict';
import test from 'node:test';
import { InternalTicketsService } from './internal-tickets.service.js';

// Admin hub ticket settings used to be ADMIN-only. Each area now has its own role permission.
const admin = { userId: 'admin-1', roleCode: 'ADMIN', departmentId: 'dept-admin', permissions: [] as string[] };
const manager = { userId: 'mgr-1', roleCode: 'CR_MANAGER', departmentId: 'dept-cc', permissions: ['STAFF_LOGIN', 'TICKET_SETTINGS_MANAGE'] };
const granted = (permission: string) => ({ ...manager, permissions: [...manager.permissions, permission] });

function service() {
  const calls: string[] = [];
  const record = (name: string) => async (args?: any) => { calls.push(name); return { id: 'row-1', ...(args?.data ?? {}) }; };
  const tx = {
    ticketCloseReason: { findMany: record('reasons.list'), create: record('reasons.create'), update: record('reasons.update'), delete: record('reasons.delete') },
    internalTicket: { count: async () => 0 },
    department: { findUnique: async () => ({ id: 'dept-x' }), update: record('routing.update') },
    departmentTicketFormConfig: { findUnique: async () => null, upsert: record('fields.config') },
    departmentTicketCustomField: { findMany: async (args: any) => { calls.push(`fields.list:${'isActive' in args.where ? 'active' : 'all'}`); return []; } },
    userTicketRule: { findUnique: async () => null, upsert: record('rules.update') },
    user: { findMany: record('rules.list') },
  };
  return { calls, svc: new InternalTicketsService({ transaction: async (work: any) => work(tx) } as any, null as any, null as any) };
}

test('ADMIN keeps every ticket settings action without holding the new permissions', async () => {
  const { svc, calls } = service();
  await svc.createSettingsReason('close', { departmentId: 'dept-x', reasonEn: 'A', reasonAr: 'ا' }, admin);
  await svc.updateSettingsRouting('dept-x', {}, admin);
  await svc.getDepartmentFields('dept-x', admin);
  await svc.updateUserTicketRules('user-2', {}, admin);
  await svc.getAllUsersRules(admin);
  assert.deepEqual(calls, ['reasons.create', 'routing.update', 'fields.list:all', 'rules.update', 'rules.list']);
});

test('TICKET_SETTINGS_MANAGE alone still does not unlock the admin-only areas', async () => {
  const { svc, calls } = service();
  await assert.rejects(svc.getSettingsReasons('close', 'dept-x', manager));
  await assert.rejects(svc.createSettingsReason('close', { departmentId: 'dept-x' }, manager));
  await assert.rejects(svc.updateSettingsRouting('dept-x', {}, manager));
  await assert.rejects(svc.getSettingsRouting('dept-x', manager));
  await assert.rejects(svc.getAllUsersRules(manager));
  await assert.rejects(svc.updateUserTicketRules('user-2', {}, manager));
  await assert.rejects(svc.getUserTicketRules('user-2', manager));
  await svc.getDepartmentFields('dept-x', manager);
  assert.deepEqual(calls, ['fields.list:active']);
});

test('each new permission unlocks only its own ticket settings area', async () => {
  const reasons = service();
  await reasons.svc.getSettingsReasons('close', 'dept-x', granted('TICKET_REASONS_MANAGE'));
  await reasons.svc.deleteSettingsReason('close', 'cr-1', granted('TICKET_REASONS_MANAGE'));
  await assert.rejects(reasons.svc.updateSettingsRouting('dept-x', {}, granted('TICKET_REASONS_MANAGE')));
  assert.deepEqual(reasons.calls, ['reasons.list', 'reasons.delete']);

  const routing = service();
  await routing.svc.getSettingsRouting('dept-x', granted('TICKET_ROUTING_MANAGE'));
  await routing.svc.updateSettingsRouting('dept-x', {}, granted('TICKET_ROUTING_MANAGE'));
  assert.deepEqual(routing.calls, ['routing.update']);

  const fields = service();
  await fields.svc.getDepartmentFields('dept-x', granted('TICKET_FIELDS_MANAGE'));
  assert.deepEqual(fields.calls, ['fields.list:all']);

  const rules = service();
  await rules.svc.getAllUsersRules(granted('TICKET_USER_RULES_MANAGE'));
  await rules.svc.getUserTicketRules('user-2', granted('TICKET_USER_RULES_MANAGE'));
  await rules.svc.updateUserTicketRules('user-2', {}, granted('TICKET_USER_RULES_MANAGE'));
  await assert.rejects(rules.svc.createSettingsReason('close', { departmentId: 'dept-x' }, granted('TICKET_USER_RULES_MANAGE')));
  assert.deepEqual(rules.calls, ['rules.list', 'rules.update']);
});
