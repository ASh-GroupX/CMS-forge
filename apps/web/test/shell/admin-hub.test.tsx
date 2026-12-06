import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AdminPage from '../../src/app/(staff)/admin/page';
import { AdminHub } from '../../src/components/admin-hub';
import { adminHubText } from '../../src/i18n/staff-admin-hub';
import { ADMIN_GROUPS, adminHubWorkspaces } from '../../src/lib/admin-hub-catalog';
import { ADMIN_SECTIONS } from '../../src/lib/staff-nav-rules';
import type { StaffSessionPrincipal } from '../../src/lib/staff-session-api';

const admin: StaffSessionPrincipal = {
  sessionId: 'test-session', userId: 'test-admin', email: null, nameEn: 'Admin', nameAr: 'الإدارة',
  roleCode: 'ADMIN', permissions: ['INTEGRATIONS_MANAGE'], branchId: null,
  branchName: null, branchNameAr: null, branchTimezone: null,
};

test('all existing admin areas have one category and a canonical destination', () => {
  const workspaces = adminHubWorkspaces(admin);
  assert.equal(workspaces.length, ADMIN_SECTIONS.length);
  assert.equal(new Set(workspaces.map(({ href }) => href)).size, ADMIN_SECTIONS.length);
  assert.deepEqual(workspaces.filter(({ group }) => group === 'tickets').map(({ key }) => key), [...ADMIN_GROUPS.tickets]);
});

test('missing session exposes no settings; restricted session exposes only assigned areas', () => {
  assert.deepEqual(adminHubWorkspaces(null), []);
  const restricted = { ...admin, roleCode: 'CUSTOM', viewMode: 'CUSTOM', permissions: ['TICKET_SETTINGS_MANAGE'], allowedNavKeys: ['admin', 'admin:ticket-settings'] };
  assert.deepEqual(adminHubWorkspaces(restricted).map(({ href }) => href), ['/admin/ticket-settings']);
  assert.equal(adminHubWorkspaces({ ...admin, permissions: [] }).some(({ key }) => key === 'apiKeys'), false);
});

test('hub localizes categories, search and guidance; links retain locale', () => {
  for (const locale of ['en', 'ar'] as const) {
    const t = adminHubText[locale];
    const html = renderToStaticMarkup(<AdminHub locale={locale} workspaces={adminHubWorkspaces(admin)} />);
    assert.match(html, new RegExp(`dir="${locale === 'ar' ? 'rtl' : 'ltr'}"`));
    for (const group of Object.keys(ADMIN_GROUPS) as Array<keyof typeof ADMIN_GROUPS>) assert.ok(html.includes(`id="admin-${group}"`));
    assert.ok(html.includes(t.search));
    assert.ok(html.includes(t.setupHint));
    for (const { path } of ADMIN_SECTIONS) assert.ok(html.includes(`href="${path}?locale=${locale}"`));
    const empty = renderToStaticMarkup(<AdminHub locale={locale} workspaces={[]} />);
    assert.ok(empty.includes(t.noAccess));
    assert.ok(!empty.includes('href='));
  }
});

test('admin page obtains link visibility from the backend session response', async () => {
  const fetchImpl: typeof fetch = async (url, init) => {
    assert.equal(new URL(String(url)).pathname, '/auth/me');
    assert.equal(new Headers(init?.headers).get('cookie'), 'cms_staff_session=test');
    return Response.json({ user: { ...admin, roleCode: 'CUSTOM', permissions: ['USERS_MANAGE'], viewMode: 'CUSTOM', allowedNavKeys: ['admin', 'admin:users'] } });
  };
  const html = renderToStaticMarkup(await AdminPage({ cookieHeader: 'cms_staff_session=test', fetchImpl, searchParams: Promise.resolve({ locale: 'en' }) }));
  assert.ok(html.includes('/admin/users?locale=en'));
  assert.ok(!html.includes('/admin/roles?locale=en'));
  const signedOut = renderToStaticMarkup(await AdminPage({ cookieHeader: '', fetchImpl }));
  assert.ok(!signedOut.includes('href='));
});
