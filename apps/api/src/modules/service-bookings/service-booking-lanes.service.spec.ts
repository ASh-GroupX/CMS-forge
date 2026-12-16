import assert from 'node:assert/strict';
import test from 'node:test';
import { ServiceBookingsController } from './service-bookings.controller.js';
import { ServiceBookingLanesService } from './service-booking-lanes.service.js';
import { parseUpsertServiceBookingLaneBody } from './dto/service-booking-lane.dto.js';

const admin = { userId: 'admin-1', roleCode: 'ADMIN', branchId: 'center-main' } as any;
const staff = { userId: 'staff-1', roleCode: 'CR_OFFICER', branchId: 'center-main' } as any;
const laneInput = {
  serviceCenterId: 'center-main', code: 'NOTES', nameEn: 'Notes', nameAr: 'نوتس', color: 'amber',
  maxDailyAppointments: 80, maxPerHour: 9, maxPerSlot: 3, position: 0, isActive: true,
};

test('Admin creates a lane and its CONFIG audit in the same transaction', async () => {
  const transactionClient = { marker: 'same-transaction' };
  let auditClient: unknown;
  const repository = {
    transaction: async (work: (client: unknown) => Promise<unknown>) => work(transactionClient),
    findCenter: async () => ({ id: 'center-main' }),
    create: async (values: any) => ({ id: 'lane-notes', ...values }),
  };
  const audit = { record: async (_record: unknown, client: unknown) => { auditClient = client; } };
  const service = new ServiceBookingLanesService(repository as any, audit as any);

  const lane = await service.upsert(laneInput, admin);
  assert.equal(lane.id, 'lane-notes');
  assert.equal(lane.maxPerHour, 9);
  assert.equal(lane.color, 'amber');
  assert.equal(auditClient, transactionClient);
});

test('non-Admin lane configuration is denied before any write', async () => {
  let wrote = false;
  const service = new ServiceBookingLanesService({ transaction: async () => { wrote = true; } } as any, {} as any);
  await assert.rejects(service.upsert(laneInput, staff), (error: any) => error?.code === 'RBAC_FORBIDDEN');
  assert.equal(wrote, false);
});

test('stale lane edits return a conflict', async () => {
  const repository = {
    transaction: async (work: (client: unknown) => Promise<unknown>) => work({}),
    findCenter: async () => ({ id: 'center-main' }),
    findLane: async () => ({ id: 'lane-notes', serviceCenterId: 'center-main' }),
    update: async () => null,
  };
  const service = new ServiceBookingLanesService(repository as any, { record: async () => undefined } as any);
  await assert.rejects(service.upsert({ ...laneInput, id: 'lane-notes', expectedUpdatedAt: '2026-11-14T10:00:00.000Z' }, admin),
    (error: any) => error?.code === 'CONFLICT');
});

test('lane write route requires session, booking lanes permission, and CSRF guards', () => {
  const guards = Reflect.getMetadata('__guards__', ServiceBookingsController.prototype.upsertBookingLane) as Array<{ name: string }>;
  assert.deepEqual(guards.map((guard) => guard.name), ['SessionAuthGuard', 'SettingPermissionGuard', 'CsrfGuard']);
  assert.deepEqual(Reflect.getMetadata('cms:auto:setting-permission', ServiceBookingsController.prototype.upsertBookingLane), { permission: 'BOOKING_LANES_MANAGE' });
});

test('a non-Admin role with BOOKING_LANES_MANAGE can create a lane and see inactive lanes', async () => {
  const lanesManager = { ...staff, permissions: ['STAFF_LOGIN', 'BOOKING_LANES_MANAGE'] };
  const repository = {
    transaction: async (work: (client: unknown) => Promise<unknown>) => work({}),
    findCenter: async () => ({ id: 'center-main' }),
    create: async (values: any) => ({ id: 'lane-2', ...values }),
    list: async (_center: string, activeOnly: boolean) => ({ activeOnly }),
  };
  const service = new ServiceBookingLanesService(repository as any, { record: async () => undefined } as any);
  assert.equal((await service.upsert(laneInput, lanesManager)).id, 'lane-2');
  assert.deepEqual(await service.list('center-main', true, lanesManager), { activeOnly: false });
  assert.throws(() => service.list('center-main', true, staff), (error: any) => error?.code === 'RBAC_FORBIDDEN');
});

test('lane color accepts only the configured palette', () => {
  assert.equal(parseUpsertServiceBookingLaneBody(laneInput).color, 'amber');
  assert.throws(() => parseUpsertServiceBookingLaneBody({ ...laneInput, color: '#ff0000' }), /Invalid booking lane/);
});

test('booking user rules and SMS settings accept ADMIN, the new permission, or the legacy per-user rule', async () => {
  const { UserBookingRulesService } = await import('./user-booking-rules.service.js');
  const rules = new Map<string, any>([['legacy-1', { canManageSettings: true }], ['staff-1', { canManageSettings: false }]]);
  const prisma = { userBookingRule: { findUnique: async ({ where }: any) => rules.get(where.userId) ?? null } };
  const service = new UserBookingRulesService(prisma as any);
  await service.checkSettingsAccess('admin-1', 'ADMIN', [], 'BOOKING_USER_RULES_MANAGE');
  await service.checkSettingsAccess('staff-1', 'CR_OFFICER', ['BOOKING_USER_RULES_MANAGE'], 'BOOKING_USER_RULES_MANAGE');
  await service.checkSettingsAccess('legacy-1', 'CR_OFFICER', [], 'BOOKING_SMS_MANAGE');
  await assert.rejects(service.checkSettingsAccess('staff-1', 'CR_OFFICER', ['BOOKING_SETTINGS_MANAGE'], 'BOOKING_SMS_MANAGE'));
  await assert.rejects(service.checkSettingsAccess('staff-1', 'CR_OFFICER', ['BOOKING_SMS_MANAGE'], 'BOOKING_USER_RULES_MANAGE'));
});
