import assert from 'node:assert/strict';
import test from 'node:test';
import { Reflector } from '@nestjs/core';
import { ServiceBookingsController } from './service-bookings.controller.js';
import { BookingSettingsGuard } from './booking-settings.guard.js';

const proto = ServiceBookingsController.prototype;
const lockedRoutes = ['upsertServiceCenter', 'deleteServiceCenter', 'upsertCarModel', 'deleteCarModel', 'upsertMaintenanceType',
  'deleteMaintenanceType', 'updateCenterRules', 'initWeekRules', 'updateBranchRules'] as const;

function guard(ownRules: Record<string, boolean> = {}) {
  const audits: any[] = [];
  const userRules = { getUserBookingRule: async (userId: string) => ({ canManageSettings: Boolean(ownRules[userId]) }) };
  return { audits, guard: new BookingSettingsGuard(new Reflector(), { record: async (r: any) => { audits.push(r); } } as any, userRules as any) };
}
const context = (principal: any, handler: Function = proto.upsertServiceCenter) => ({
  switchToHttp: () => ({ getRequest: () => ({ principal, headers: {}, method: 'POST', url: '/service-bookings/centers' }) }),
  getHandler: () => handler, getClass: () => ServiceBookingsController,
}) as any;
const staff = { userId: 'staff-1', roleCode: 'CR_OFFICER', branchId: null, permissions: ['STAFF_LOGIN'], allowedNavKeys: [] };

test('every service booking settings write route is locked to booking settings managers', () => {
  for (const route of lockedRoutes) {
    const guards = (Reflect.getMetadata('__guards__', proto[route]) as Array<{ name: string }>).map((g) => g.name);
    assert.deepEqual(guards, ['SessionAuthGuard', 'BookingSettingsGuard'], route);
    assert.deepEqual(Reflect.getMetadata('cms:auto:setting-permission', proto[route]),
      { permission: 'BOOKING_SETTINGS_MANAGE', navKey: 'admin:booking-settings' }, route);
  }
});

test('ADMIN, the permission, an explicit page grant, or the own booking rule are allowed', async () => {
  const { guard: g } = guard({ 'rule-1': true });
  assert.equal(await g.canActivate(context({ ...staff, roleCode: 'ADMIN', permissions: [] })), true);
  assert.equal(await g.canActivate(context({ ...staff, roleCode: 'BRANCH_MANAGER', permissions: ['BOOKING_SETTINGS_MANAGE'] })), true);
  assert.equal(await g.canActivate(context({ ...staff, allowedNavKeys: ['admin', 'admin:booking-settings'] })), true);
  assert.equal(await g.canActivate(context({ ...staff, userId: 'rule-1' })), true);
});

test('any other signed-in user is denied and the denial is audited', async () => {
  const { guard: g, audits } = guard();
  for (const principal of [staff, { ...staff, allowedNavKeys: ['admin', 'admin:users'] }, { ...staff, permissions: ['BOOKING_LANES_MANAGE'] }]) {
    await assert.rejects(g.canActivate(context(principal, proto.deleteCarModel)), (error: any) => error?.code === 'RBAC_FORBIDDEN');
  }
  assert.equal(audits.length, 3);
  assert.ok(audits.every((a) => a.action === 'permission_forbidden' && a.metadata.requiredPermissions[0] === 'BOOKING_SETTINGS_MANAGE'));
});

test("reading another user's booking rules needs the user rules permission", async () => {
  const { UserBookingRulesService } = await import('./user-booking-rules.service.js');
  const prisma = { userBookingRule: { findUnique: async ({ where }: any) => ({ userId: where.userId, canManageSettings: false }) } };
  const controller = new ServiceBookingsController({} as any, new UserBookingRulesService(prisma as any));
  assert.equal((await controller.getUserRules('staff-1', { principal: staff } as any) as any).userId, 'staff-1');
  await assert.rejects(controller.getUserRules('other', { principal: staff } as any), /permission/);
  const manager = { ...staff, permissions: ['BOOKING_USER_RULES_MANAGE'] };
  assert.equal((await controller.getUserRules('other', { principal: manager } as any) as any).userId, 'other');
});
