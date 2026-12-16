import assert from 'node:assert/strict';
import test from 'node:test';
import { Reflector } from '@nestjs/core';
import { ComplaintSettingsController } from './complaint-settings.controller.js';
import { ComplaintTemplatesController } from './complaint-templates.controller.js';
import { SettingPermissionGuard } from '../../core/setting-permission.guard.js';

const writes = (cls: any) => Object.getOwnPropertyNames(cls.prototype).filter((name) => Reflect.getMetadata('method', cls.prototype[name]) !== undefined
  && Reflect.getMetadata('method', cls.prototype[name]) !== 0);
const reads = (cls: any) => Object.getOwnPropertyNames(cls.prototype).filter((name) => Reflect.getMetadata('method', cls.prototype[name]) === 0);

test('complaint settings and complaint template writes are locked; reads used by complaint forms stay open', () => {
  for (const [cls, permission, navKey] of [[ComplaintSettingsController as any, 'COMPLAINT_SETTINGS_MANAGE', 'admin:complaint-settings'],
    [ComplaintTemplatesController as any, 'MASTER_DATA_MANAGE', 'admin:complaint-templates']] as const) {
    assert.ok(writes(cls).length >= 3);
    for (const name of writes(cls)) {
      assert.deepEqual((Reflect.getMetadata('__guards__', cls.prototype[name]) as any[]).map((g) => g.name), ['SettingPermissionGuard'], name);
      assert.deepEqual(Reflect.getMetadata('cms:auto:setting-permission', cls.prototype[name]), { permission, navKey }, name);
    }
    for (const name of reads(cls)) assert.equal(Reflect.getMetadata('cms:auto:setting-permission', cls.prototype[name]), undefined, name);
  }
});

test('complaint settings writes allow ADMIN, the permission or the explicit page; deny anyone else with an audit entry', async () => {
  const audits: any[] = [];
  const guard = new SettingPermissionGuard(new Reflector(), { record: async (r: any) => { audits.push(r); } } as any);
  const handler = ComplaintSettingsController.prototype.createRootCause;
  const ctx = (principal: any) => ({ switchToHttp: () => ({ getRequest: () => ({ principal, headers: {}, method: 'POST', url: '/complaints/settings/root-causes' }) }),
    getHandler: () => handler, getClass: () => ComplaintSettingsController }) as any;
  const officer = { userId: 'o-1', roleCode: 'CR_OFFICER', branchId: null, permissions: ['STAFF_LOGIN'], allowedNavKeys: [] };
  assert.equal(await guard.canActivate(ctx({ ...officer, roleCode: 'ADMIN' })), true);
  assert.equal(await guard.canActivate(ctx({ ...officer, roleCode: 'CR_MANAGER', permissions: ['COMPLAINT_SETTINGS_MANAGE'] })), true);
  assert.equal(await guard.canActivate(ctx({ ...officer, allowedNavKeys: ['admin', 'admin:complaint-settings'] })), true);
  await assert.rejects(guard.canActivate(ctx(officer)), (error: any) => error?.code === 'RBAC_FORBIDDEN');
  assert.equal(audits[0]?.action, 'permission_forbidden');
});
