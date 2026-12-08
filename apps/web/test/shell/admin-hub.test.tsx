import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Suspense } from 'react';
import AdminPage from '../../src/app/(staff)/admin/page';
import { AdminHub } from '../../src/components/admin-hub';
import { AdminHubContent } from '../../src/components/admin-hub/content';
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
  const page = await AdminPage({ cookieHeader: 'cms_staff_session=test', fetchImpl, searchParams: Promise.resolve({ locale: 'en' }) });
  assert.equal(page.type, Suspense);
  const html = renderToStaticMarkup(await AdminHubContent({ locale: 'en', cookieHeader: 'cms_staff_session=test', fetchImpl }));
  assert.ok(html.includes('/admin/users?locale=en'));
  assert.ok(!html.includes('/admin/roles?locale=en'));
  const signedOut = renderToStaticMarkup(await AdminHubContent({ locale: 'en', cookieHeader: '', fetchImpl }));
  assert.ok(!signedOut.includes('href='));
});

test('backend failure shows an alert with retry, not the no-access empty state', async () => {
  const failing: typeof fetch = async () => { throw new Error('network down'); };
  const html = renderToStaticMarkup(await AdminHubContent({ locale: 'ar', cookieHeader: 'cms_staff_session=test', fetchImpl: failing }));
  assert.match(html, /role="alert"/);
  assert.ok(html.includes(adminHubText.ar.unavailableTitle));
  assert.ok(html.includes('href="/admin?locale=ar"'));
  assert.ok(!html.includes(adminHubText.ar.noAccess));
});

test('QR complaint fields link appears only where the page itself allows access', () => {
  const portalAdmin = adminHubWorkspaces(admin).find(({ key }) => key === 'portalIntake');
  assert.deepEqual(portalAdmin?.children.map(({ href }) => href), ['/admin/portal-intake/fields']);
  const customWithoutPortal = { ...admin, roleCode: 'CUSTOM', viewMode: 'CUSTOM', permissions: ['MASTER_DATA_MANAGE'], allowedNavKeys: ['admin', 'admin:branches'] };
  assert.equal(adminHubWorkspaces(customWithoutPortal).some(({ children }) => children.length), false);
  const html = renderToStaticMarkup(<AdminHub locale="en" workspaces={adminHubWorkspaces(admin)} />);
  assert.ok(html.includes('href="/admin/portal-intake/fields?locale=en"'));
});
