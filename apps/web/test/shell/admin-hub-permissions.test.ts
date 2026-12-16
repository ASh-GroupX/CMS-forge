import assert from 'node:assert/strict';
import test from 'node:test';
import { canAccessAdminSection, canManagePortalIntake, navForPrincipal } from '../../src/lib/staff-nav-rules';
import { adminRolesText } from '../../src/i18n/staff-admin-roles';

const newPermissions = [
  'TICKET_REASONS_MANAGE', 'TICKET_ROUTING_MANAGE', 'TICKET_FIELDS_MANAGE', 'TICKET_USER_RULES_MANAGE',
  'BOOKING_LANES_MANAGE', 'BOOKING_CALENDAR_MANAGE', 'BOOKING_USER_RULES_MANAGE', 'BOOKING_SMS_MANAGE', 'PORTAL_INTAKE_MANAGE',
];

test('each new admin hub permission opens its page in the admin hub', () => {
  const opens = (section: string, permission: string) => canAccessAdminSection(section, [], ['STAFF_LOGIN', permission], 'CR_MANAGER', 'BOTH');
  for (const permission of ['BOOKING_LANES_MANAGE', 'BOOKING_CALENDAR_MANAGE', 'BOOKING_USER_RULES_MANAGE', 'BOOKING_SMS_MANAGE']) {
    assert.equal(opens('admin:booking-settings', permission), true, permission);
  }
  assert.equal(opens('admin:ticket-settings', 'TICKET_REASONS_MANAGE'), true);
  assert.equal(opens('admin:ticket-settings', 'TICKET_ROUTING_MANAGE'), true);
  assert.equal(opens('admin:internal-tickets', 'TICKET_FIELDS_MANAGE'), true);
  assert.equal(opens('admin:internal-tickets', 'TICKET_USER_RULES_MANAGE'), true);
  assert.equal(opens('admin:sla', 'SLA_MANAGE'), true);
  assert.equal(opens('admin:portal-intake', 'PORTAL_INTAKE_MANAGE'), true);
  assert.equal(canManagePortalIntake('CR_MANAGER', 'BOTH', [], ['PORTAL_INTAKE_MANAGE']), true);
  assert.ok(navForPrincipal('CR_MANAGER', ['BOOKING_CALENDAR_MANAGE']).includes('admin'));
});

test('a permission does not open unrelated admin hub pages', () => {
  assert.equal(canAccessAdminSection('admin:internal-tickets', [], ['TICKET_REASONS_MANAGE'], 'CR_MANAGER', 'BOTH'), false);
  assert.equal(canAccessAdminSection('admin:ticket-settings', [], ['BOOKING_LANES_MANAGE'], 'CR_MANAGER', 'BOTH'), false);
  assert.equal(canAccessAdminSection('admin:portal-intake', [], ['MASTER_DATA_MANAGE'], 'CR_MANAGER', 'BOTH'), false);
  assert.ok(!navForPrincipal('CR_OFFICER', ['STAFF_LOGIN']).includes('admin'));
});

test('ADMIN keeps every admin hub page', () => {
  for (const section of ['admin:booking-settings', 'admin:ticket-settings', 'admin:internal-tickets', 'admin:portal-intake', 'admin:sla']) {
    assert.equal(canAccessAdminSection(section, [], [], 'ADMIN', 'BOTH'), true, section);
  }
});

test('every new permission has an English and Arabic explanation in the roles editor', () => {
  for (const permission of newPermissions) {
    assert.ok(adminRolesText.en.permissionHelp[permission]?.startsWith('Admin hub'), permission);
    assert.ok(adminRolesText.ar.permissionHelp[permission]?.startsWith('مركز الإدارة'), permission);
  }
});

test('Admin hub tabs follow the role permissions', async () => {
  const { bookingSettingsTabs, ticketSettingsTabs, internalTicketsAdminTabs, BOOKING_SETTINGS_TABS, TICKET_SETTINGS_TABS } = await import('../../src/lib/admin-tab-access');
  const admin = { roleCode: 'ADMIN', permissions: [], allowedNavKeys: [] };
  assert.deepEqual(bookingSettingsTabs(admin, false), [...BOOKING_SETTINGS_TABS]);
  assert.deepEqual(ticketSettingsTabs(admin), [...TICKET_SETTINGS_TABS]);
  assert.deepEqual(internalTicketsAdminTabs(admin), ['fields', 'rules']);

  const branchManager = { roleCode: 'BRANCH_MANAGER', permissions: ['BOOKING_SETTINGS_MANAGE'], allowedNavKeys: [] };
  const tabs = bookingSettingsTabs(branchManager, false);
  assert.ok(tabs.includes('hours') && tabs.includes('centers') && tabs.includes('cars'));
  assert.ok(!tabs.includes('lanes') && !tabs.includes('closures') && !tabs.includes('user-rules') && !tabs.includes('sms-reminder'));
  assert.deepEqual(bookingSettingsTabs({ roleCode: 'X', permissions: ['BOOKING_CALENDAR_MANAGE'] }, false), ['closures']);
  assert.ok(bookingSettingsTabs(branchManager, true).includes('user-rules'));
  assert.ok(bookingSettingsTabs({ roleCode: 'X', permissions: [], allowedNavKeys: ['admin', 'admin:booking-settings'] }, false).includes('hours'));

  const crManager = { roleCode: 'CR_MANAGER', permissions: ['TICKET_SETTINGS_MANAGE'] };
  assert.deepEqual(ticketSettingsTabs(crManager), []);
  assert.deepEqual(internalTicketsAdminTabs(crManager), []);
  assert.deepEqual(ticketSettingsTabs({ ...crManager, permissions: ['TICKET_ROUTING_MANAGE'] }), ['routing']);
  assert.deepEqual(internalTicketsAdminTabs({ ...crManager, permissions: ['TICKET_USER_RULES_MANAGE'] }), ['rules']);
});
