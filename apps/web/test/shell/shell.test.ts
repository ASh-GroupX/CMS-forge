import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildStaffComplaintCreateSubmission, ComplaintCreateForm } from '../../src/app/complaint-create-form';
import StaffShellPage from '../../src/app/page';
import DealHandoffPage from '../../src/app/(staff)/deals/handoff/page';
import ConfidentialCasePage from '../../src/app/(staff)/cases/confidential/[caseId]/page';
import DashboardPage from '../../src/app/(staff)/dashboard/page';
import EmployeeTodayPage from '../../src/app/(staff)/tasks/today/page';
import SentTasksPage from '../../src/app/(staff)/tasks/sent/page';
import PromisesPage from '../../src/app/(staff)/tasks/promises/page';
import ManagerControlRoomPage from '../../src/app/(staff)/tasks/manager/page';
import { navForPrincipal, shouldRedirectStaffRoute, firstAllowedPath, isRouteForbidden } from '../../src/app/(staff)/layout';
import ComplaintsPage from '../../src/app/(staff)/complaints/(list)/page';
import NewComplaintPage from '../../src/app/(staff)/complaints/new/page';
import ComplaintDetailPage from '../../src/app/(staff)/complaints/[id]/page';
import AuditPage from '../../src/app/(staff)/audit/page';
import AdminPage from '../../src/app/(staff)/admin/page';
import { AdminHubContent } from '../../src/components/admin-hub/content';
import AdminBranchesPage from '../../src/app/(staff)/admin/branches/page';
import AdminCategoriesPage from '../../src/app/(staff)/admin/categories/page';
import AdminNotificationTemplatesPage from '../../src/app/(staff)/admin/notification-templates/page';
import AdminUsersPage from '../../src/app/(staff)/admin/users/page';
import { AdminUsersRoles } from '../../src/components/admin-users-roles';
import PasswordResetPage from '../../src/app/(staff)/auth/reset/page';
import NotificationsPage from '../../src/app/(staff)/notifications/page';
import ReportsPage from '../../src/app/(staff)/reports/page';
import { ReportsDashboard } from '../../src/app/reports-dashboard';
import PortalSubmissionPage from '../../src/app/portal/page';
import PortalSurveyPage from '../../src/app/portal/survey/page';
import PortalTrackingPage from '../../src/app/portal/track/page';
import { buildPortalComplaintSubmission, PortalSubmissionScreen } from '../../src/components/portal-submission';
import { PortalSurveyScreen } from '../../src/components/portal-survey';
import { PortalTrackingPreview } from '../../src/components/portal-tracking';
import { ComplaintAttachmentControls } from '../../src/components/complaint-attachment-controls';
import { ComplaintDetailWorkspace } from '../../src/components/complaint-detail-workspace';
import { ComplaintWorkspace } from '../../src/components/complaint-workspace';
import { ContextRail } from '../../src/components/complaint-workspace/context-rail';
import { ComplaintIntakeWorkspace } from '../../src/components/complaint-intake-workspace';
import { ComplaintWorkflowModal } from '../../src/components/complaint-workflow-modal';
import { ComplaintAuditLogSection } from '../../src/components/complaint-workspace/audit-log-section';
import { AuditViewer } from '../../src/components/audit-viewer';
import { adminBranchesText } from '../../src/i18n/staff-admin-branches';
import { adminCategoriesSlaText } from '../../src/i18n/staff-admin-categories-sla';
import { adminNotificationTemplatesText } from '../../src/i18n/staff-admin-notification-templates';
import { adminUsersText } from '../../src/i18n/staff-admin-users';
import { auditViewerText } from '../../src/i18n/staff-audit-viewer';
import { attachmentText } from '../../src/i18n/staff-attachments';
import { complaintDetailText } from '../../src/i18n/staff-complaint-detail';
import { complaintStatusLabel } from '../../src/i18n/domain-labels';
import { complaintTabsText } from '../../src/i18n/staff-complaint-tabs';
import { collaborationText } from '../../src/i18n/staff-collaboration';
import { complaintRelationsText } from '../../src/i18n/staff-complaint-relations';
import { complaintCreateText } from '../../src/i18n/staff-complaint-create';
import { confirmationText } from '../../src/i18n/staff-confirmations';
import { notificationCenterText } from '../../src/i18n/staff-notification-center';
import { portalSubmissionText } from '../../src/i18n/portal-submission';
import { portalShellText } from '../../src/i18n/portal-shell';
import { portalSurveyText } from '../../src/i18n/portal-survey';
import { portalTimelineText, portalTrackingText } from '../../src/i18n/portal-tracking';
import { reportCatalogText, reportsDashboardText } from '../../src/i18n/staff-reports-dashboard';
import { employeeTodayText } from '../../src/i18n/staff-employee-today';
import { sentTasksText } from '../../src/i18n/staff-sent-tasks';
import { staffPromisesText } from '../../src/i18n/staff-promises';
import { managerControlRoomText } from '../../src/i18n/staff-manager-control-room';
import { dealHandoffText } from '../../src/i18n/staff-deal-handoff';
import { confidentialCaseText } from '../../src/i18n/staff-confidential-cases';
import { staffShellText } from '../../src/i18n/staff-shell';
import { applyDmsMatchToCorrectionFields, type CorrectionFields } from '../../src/components/complaint-detail-workspace/provenance-correction-panel';
import { isActiveNav } from '../../src/app/app-shell';
import { AttachmentDropzone, DataTable, Field, FilterBar, MetricStrip, PageHeader, StateBlock, StatusBadge, Timeline } from '../../src/components/shared/ui-primitives';
import { TableCell, TableRow } from '../../src/components/ui/table';
import { AssignmentPicker } from '../../src/components/shared/assignment-picker';
import { deferMouseSelectToClick } from '../../src/components/ui/select';
import { assigneeLabel } from '../../src/components/task-board/board-card';
import { departmentLabel } from '../../src/components/task-board/board-card-department';

test('administration navigation follows effective permissions for built-in and custom roles', () => {
  const adminPermissions = ['STAFF_LOGIN', 'USERS_MANAGE'];
  assert.equal(navForPrincipal('ADMIN', adminPermissions).includes('admin'), true);
  assert.equal(navForPrincipal('QA_CUSTOM', adminPermissions).includes('admin'), true);
  assert.equal(navForPrincipal('QA_CUSTOM', ['STAFF_LOGIN']).includes('admin'), false);
  assert.equal(staffShellText.en.nav.admin.length > 0, true);
  assert.equal(staffShellText.ar.nav.admin.length > 0, true);
});

test('navigation routing respects custom viewMode and allowedNavKeys', () => {
  const staffPermissions = ['COMPLAINT_CREATE', 'INTERNAL_TICKET_CREATE'];

  const internalNav = navForPrincipal('STAFF', staffPermissions, {
    viewMode: 'INTERNAL_TICKETS',
    allowedNavKeys: ['internalTickets', 'tasks'],
  });
  assert.equal(internalNav.includes('dashboard'), false);
  assert.equal(internalNav.includes('internalTickets'), true);
  assert.equal(firstAllowedPath(internalNav, 'en'), '/internal-tickets?locale=en');
  assert.equal(isRouteForbidden('/dashboard', internalNav), true);
  assert.equal(isRouteForbidden('/internal-tickets', internalNav), false);

  const complaintsOnly = navForPrincipal('STAFF', staffPermissions, {
    viewMode: 'CUSTOM',
    allowedNavKeys: ['complaints'],
  });
  assert.equal(firstAllowedPath(complaintsOnly, 'ar'), '/complaints?locale=ar');
  assert.equal(isRouteForbidden('/dashboard', complaintsOnly), true);
  for (const route of ['/deals/handoff', '/cases/confidential/case_1']) {
    assert.equal(isRouteForbidden(route, complaintsOnly), true);
    assert.equal(isRouteForbidden(route, ['tasks']), false);
  }

  const emptyNav = navForPrincipal('STAFF', staffPermissions, {
    viewMode: 'CUSTOM',
    allowedNavKeys: [],
  });
  assert.equal(emptyNav.length > 0, true);
  assert.equal(firstAllowedPath(emptyNav, 'en').includes('locale=en'), true);
});

test('custom role page defaults show selected routes and keep unselected routes closed', () => {
  const nav = navForPrincipal('SERVICE_LEAD', ['STAFF_LOGIN', 'BOOKING_SETTINGS_MANAGE', 'AUDIT_VIEW'], {
    viewMode: 'CUSTOM', allowedNavKeys: ['serviceBooking', 'admin:booking-settings', 'admin'],
  });
  assert.deepEqual(nav, ['serviceBooking', 'admin']);
  assert.equal(isRouteForbidden('/service-booking', nav), false);
  assert.equal(isRouteForbidden('/customers', nav), true);
  assert.equal(isRouteForbidden('/admin/users', nav, ['serviceBooking', 'admin:booking-settings', 'admin']), true);
  const auditNav = navForPrincipal('SERVICE_LEAD', ['STAFF_LOGIN', 'AUDIT_VIEW'], {
    viewMode: 'CUSTOM', allowedNavKeys: ['audit'],
  });
  assert.deepEqual(auditNav, ['audit']);
});

test('department-only board labels remain readable in English and Arabic without an assignee', () => {
  const department = { departmentName: 'Service', departmentNameAr: 'الصيانة' };
  const noAssignee = { assigneeName: null, assigneeNameAr: null };
  assert.equal(departmentLabel(department, 'en'), 'Service');
  assert.equal(departmentLabel(department, 'ar'), 'الصيانة');
  assert.equal(assigneeLabel(noAssignee, 'en', 'Unassigned'), 'Unassigned');
  assert.equal(assigneeLabel(noAssignee, 'ar', 'غير معين'), 'غير معين');
});

test('shared select defers mouse selection until click without changing touch behavior', () => {
  let mousePrevented = false;
  let touchPrevented = false;
  let mouseFocused = false;

  deferMouseSelectToClick({
    currentTarget: { focus: (options?: FocusOptions) => { mouseFocused = options?.preventScroll === true; } },
    pointerType: 'mouse',
    preventDefault: () => { mousePrevented = true; },
  } as React.PointerEvent);
  deferMouseSelectToClick({
    currentTarget: { focus: () => { throw new Error('touch item must not be focused by the mouse deferral'); } },
    pointerType: 'touch',
    preventDefault: () => { touchPrevented = true; },
  } as React.PointerEvent);

  assert.equal(mousePrevented, true);
  assert.equal(mouseFocused, true);
  assert.equal(touchPrevented, false);
});

test('shared UI primitives render accessible operational markup', () => {
  const html = renderToStaticMarkup(
    React.createElement('section', null,
      React.createElement(PageHeader, { title: 'Queue', description: 'Scoped operational work', actions: React.createElement('a', { href: '/complaints' }, 'Open') }),
      React.createElement(StateBlock, { message: 'Record changed by someone else', tone: 'conflict' }),
      React.createElement(FilterBar, { action: '/complaints' }, React.createElement(Field, { id: 'shared-search', label: 'Search' }, React.createElement('input', { id: 'shared-search', name: 'search' }))),
      React.createElement(DataTable, { headers: ['Reference', 'Status'] },
        React.createElement(TableRow, null,
          React.createElement(TableCell, null, 'CMP-1'),
          React.createElement(TableCell, null, React.createElement(StatusBadge, { tone: 'success' }, 'Closed')),
        ),
      ),
      React.createElement(MetricStrip, { items: [{ description: 'Past SLA target', label: 'Overdue', tone: 'danger', value: '2' }] }),
      React.createElement(Timeline, { emptyText: 'No timeline', items: [{ meta: '2026-06-01', text: 'Submitted' }] }),
      React.createElement(AttachmentDropzone, { id: 'shared-attachment', label: 'Choose file', rules: ['PDF only'] }),
    ),
  );

  assert.match(html, /<h1[^>]*>Queue<\/h1>/);
  assert.match(html, /role="alert"/);
  assert.match(html, /action="\/complaints"/);
  assert.match(html, /<table/);
  assert.match(html, /Closed/);
  assert.match(html, /type="file"/);
});

test('staff shell renders English LTR operational navigation', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', role: 'admin', session: 'signed-in' }) }),
  );

  assert.match(html, /dir="ltr"/);
  assert.match(html, /Staff Operations/);
  assert.match(html, /Today/);
  assert.match(html, /Tasks/);
  assert.match(html, /Communication/);
  assert.match(html, /Customers/);
  assert.match(html, /Internal Tickets/);
  assert.match(html, /Overview/);
  assert.match(html, /Cases/);
  assert.match(html, /Create complaint/);
  assert.match(html, /Admin/);
  assert.match(html, /Reports/);
  assert.match(html, /Audit/);
  assert.match(html, /Notifications/);
});

test('staff shell renders app top bar controls', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', role: 'admin', session: 'signed-in' }) }),
  );

  assert.match(html, /aria-label="Switch language"/);
  assert.match(html, /href="\/dashboard\?locale=ar"/);
  assert.match(html, /aria-label="Toggle theme"/);
  assert.match(html, /aria-pressed="false"/);
  assert.match(html, /Skip to main content/);
  assert.match(html, /href="#staff-main"/);
});

test('staff shell active route helper distinguishes queue create and detail routes', () => {
  assert.equal(isActiveNav('complaints', '/complaints', '/complaints'), true);
  assert.equal(isActiveNav('complaints', '/complaints', '/complaints/new'), false);
  assert.equal(isActiveNav('create', '/complaints/new', '/complaints/new'), true);
  assert.equal(isActiveNav('complaints', '/complaints', '/complaints/cmp_1'), true);
  assert.equal(isActiveNav('customers', '/customers', '/complaints/cmp_1'), false);
});

test('root and textarea avoid hydration-prone client mutations', () => {
  const rootSource = readFileSync('apps/web/src/app/layout.tsx', 'utf8');
  const textareaSource = readFileSync('apps/web/src/components/ui/textarea.tsx', 'utf8');

  // The static pre-router history bridge only dispatches events. It must never
  // mutate document markup or interpolate request/user content before hydration.
  const bridgeSource = readFileSync('apps/web/src/lib/staff-history-bridge.ts', 'utf8');
  assert.match(rootSource, /<script id="staff-history-bridge" dangerouslySetInnerHTML=\{\{ __html: STAFF_HISTORY_BRIDGE \}\} \/>/);
  assert.equal((rootSource.match(/<script/g) ?? []).length, 1);
  assert.doesNotMatch(rootSource, /document\./);
  assert.match(bridgeSource, /window\.addEventListener\('popstate'/);
  assert.match(bridgeSource, /window\.dispatchEvent\(new CustomEvent\('cms:before-history'/);
  assert.doesNotMatch(bridgeSource, /document\.|innerHTML|outerHTML|location|cookie|\$\{|<\/script/i);
  assert.match(textareaSource, /data-enable-grammarly="false"/);
  assert.match(textareaSource, /data-lt-active="false"/);
  assert.match(textareaSource, /spellCheck=\{false\}/);
});

test('auth and staff navigation follow theme tokens without horizontal rail overflow', () => {
  const globals = readFileSync('apps/web/src/globals.css', 'utf8');
  const shell = readFileSync('apps/web/src/app/app-shell.tsx', 'utf8');

  assert.match(globals, /:root[\s\S]*--nav-surface: 350 100% 95%/);
  assert.match(globals, /\.dark[\s\S]*--nav-surface: 210 24% 8%/);
  assert.match(shell, /overflow-x-hidden[\s\S]*overflow-y-auto/);
  assert.match(shell, /grid-cols-\[1\.5rem_minmax\(0,1fr\)\]/);
  assert.match(shell, /bg-brand text-primary-foreground/);
});

test('form dropdowns use the themed Radix viewport, Lucide chevron, and semantic scrollbars', () => {
  const globals = readFileSync('apps/web/src/globals.css', 'utf8');
  const select = readFileSync('apps/web/src/components/ui/select.tsx', 'utf8');
  const formSelect = readFileSync('apps/web/src/components/ui/form-select.tsx', 'utf8');
  const scrollbars = readFileSync('apps/web/src/styles/scrollbars.css', 'utf8');

  assert.match(globals, /@import "\.\/styles\/scrollbars\.css"/);
  assert.match(formSelect, /<SelectContent>/);
  assert.match(select, /h-\[var\(--radix-select-trigger-height\)\] w-full min-w-\[var\(--radix-select-trigger-width\)\]/);
  assert.match(select, /<ChevronDown className="h-4 w-4 opacity-50"/);
  assert.match(select, /data-slot="select-viewport"/);
  assert.match(scrollbars, /scrollbar-color:/);
  assert.match(scrollbars, /::-webkit-scrollbar-thumb:hover/);
  assert.match(scrollbars, /var\(--color-brand\)/);
});

test('staff routes require a session except password reset', () => {
  assert.equal(shouldRedirectStaffRoute(false, '/dashboard'), true);
  assert.equal(shouldRedirectStaffRoute(false, '/complaints/new'), true);
  assert.equal(shouldRedirectStaffRoute(false, '/auth/reset'), false);
  assert.equal(shouldRedirectStaffRoute(true, '/complaints/new'), false);
});

test('staff shell renders Arabic RTL labels', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', role: 'admin', session: 'signed-in' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.subtitle));
  assert.ok(html.includes(staffShellText.ar.nav.tasks[0]));
  assert.ok(html.includes(staffShellText.ar.nav.internalTickets[0]));
  assert.ok(html.includes(staffShellText.ar.nav.communication[0]));
  assert.ok(html.includes(staffShellText.ar.nav.customers[0]));
  assert.ok(html.includes(staffShellText.ar.nav.serviceBooking[0]));
  assert.ok(html.includes(staffShellText.ar.nav.dashboard[0]));
  assert.ok(html.includes(staffShellText.ar.nav.complaints[0]));
  assert.ok(html.includes(staffShellText.ar.nav.create[0]));
  assert.ok(html.includes(staffShellText.ar.nav.admin[0]));
  assert.ok(html.includes(staffShellText.ar.nav.reports[0]));
  assert.ok(html.includes(staffShellText.ar.nav.audit[0]));
  assert.ok(html.includes(staffShellText.ar.nav.notifications[0]));
});

test('staff shell falls back to English for unsupported locale input', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'fr' }) }));

  assert.match(html, /dir="ltr"/);
  assert.match(html, /Staff Operations/);
  assert.doesNotMatch(html, /dir="rtl"/);
});

test('staff shell shows only generic login failure text', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ auth: 'error' }) }));

  assert.match(html, /Sign-in failed\. Check the username and password, then try again\./);
  assert.doesNotMatch(html, /inactive/i);
  assert.doesNotMatch(html, /locked/i);
});

test('staff login surface has no preview sign-in shortcuts', () => {
  const panelSource = readFileSync('apps/web/src/app/staff-shell-panels.tsx', 'utf8');
  const pageSource = readFileSync('apps/web/src/app/page.tsx', 'utf8');

  assert.doesNotMatch(panelSource, /previewSignedIn|previewError|Preview signed-in shell|Preview error/);
  assert.doesNotMatch(pageSource, /hasPreviewParam/);
  assert.match(pageSource, /if \(await isNextRequest\(\)\)/);
});

test('staff shell renders signed-in preview with logout affordance', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ session: 'signed-in' }) }));

  assert.match(html, /Signed in/);
  assert.match(html, /Log out/);
  assert.match(html, /type="submit"/);
  assert.doesNotMatch(html, /Staff sign in/);
});

test('staff role preview hides admin-only navigation', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ session: 'signed-in', role: 'staff' }) }),
  );

  assert.match(html, /Role preview/);
  assert.match(html, /Admin-only surfaces hidden/);
  assert.doesNotMatch(html, /Team work that needs help/);
  assert.doesNotMatch(html, /Set users, branches, and categories/);
});

test('admin role preview shows admin-only navigation', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ session: 'signed-in', role: 'admin' }) }),
  );

  assert.match(html, /Admin/);
  assert.match(html, /Customers/);
  assert.match(html, /Internal Tickets/);
  assert.match(html, /Set users, branches, and categories/);
  assert.doesNotMatch(html, /Admin-only surfaces hidden/);
});

test('staff shell resolves signed-in authority from auth me session principal', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    return jsonResponse({ user: principal({ roleCode: 'ADMIN', branchId: null }) });
  };
  const html = renderToStaticMarkup(
    await StaffShellPage({
      cookieHeader: 'cms_staff_session=raw-session; other=value',
      fetchImpl,
      searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }),
    }),
  );

  assert.equal(String(calls[0]?.input), 'http://localhost:3000/auth/me');
  assert.deepEqual(calls[0]?.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session; other=value',
  });
  assert.equal(calls[0]?.init?.cache, 'no-store');
  assert.match(html, /Admin/);
  assert.match(html, /Set users, branches, and categories/);
  assert.doesNotMatch(html, /Admin-only surfaces hidden/);
});

test('staff shell ignores role query when a real session principal is present', async () => {
  const fetchImpl: typeof fetch = async () => jsonResponse({ user: principal({ roleCode: 'CR_OFFICER' }) });
  const html = renderToStaticMarkup(
    await StaffShellPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ role: 'admin', session: 'signed-in' }),
    }),
  );

  assert.match(html, /Admin-only surfaces hidden/);
  assert.doesNotMatch(html, /Set users, branches, and categories/);
  assert.doesNotMatch(html, /Reports dashboard/);
});

test('staff shell does not call auth me without a staff session cookie', async () => {
  let calls = 0;
  const fetchImpl: typeof fetch = async () => {
    calls += 1;
    return jsonResponse({});
  };
  const html = renderToStaticMarkup(
    await StaffShellPage({ cookieHeader: 'other=value', fetchImpl, searchParams: Promise.resolve({ locale: 'en' }) }),
  );

  assert.equal(calls, 0);
  assert.doesNotMatch(html, /Ahmed Al-Masri/);
});

test('Arabic role preview keeps RTL direction and localized hidden state', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', session: 'signed-in', role: 'staff' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.role.label));
  assert.ok(html.includes(staffShellText.ar.role.adminHidden));
});

test('portal submission renders English responsive complaint form', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    return jsonResponse(publicPortalOptions());
  };
  const html = renderToStaticMarkup(await PortalSubmissionPage({ fetchImpl, searchParams: Promise.resolve({ locale: 'en' }) }));

  assert.match(html, /dir="ltr"/);
  assert.ok(html.includes(portalShellText.en.skipToMain));
  assert.ok(html.includes(portalShellText.en.navLabel));
  assert.ok(html.includes(portalShellText.en.footerLabel));
  assert.ok(html.includes(portalShellText.en.trust));
  assert.match(html, /Customer complaint portal/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /href="\/portal\?locale=ar"/);
  assert.doesNotMatch(html, /href="\/portal\/(track|survey)\?locale=en"/);
  assert.match(html, /Customer name/);
  assert.match(html, /Customer phone/);
  assert.doesNotMatch(html, /name="branchId"|name="categoryId"|name="departmentId"|name="severity"|name="subject"/);
  assert.match(html, /Incident date/);
  assert.match(html, /What happened\?/);
  assert.match(html, /Car make/);
  assert.match(html, /Car model/);
  assert.match(html, /Vehicle VIN/);
  assert.ok(html.includes(portalSubmissionText.en.rules[0]));
  assert.match(html, /Add photos, invoices, or PDFs/);
  assert.match(html, /name="attachments"/);
  assert.match(html, /multiple=""/);
  assert.match(html, /accept="\.jpg,\.jpeg,image\/jpeg"/);
  assert.doesNotMatch(html, /webp|audio|video|mp3|wav|mp4/i);
  assert.match(html, /Submit complaint/);
  assert.equal(String(calls[0]?.input), 'http://localhost:3000/portal/options');
  assert.deepEqual(calls[0]?.init?.headers, { Accept: 'application/json' });
  assert.doesNotMatch(html, /audit|DMS|staff PII|internal comments/i);
  assert.doesNotMatch(html, /ownerId|branchScope|provider|credential/i);
});

test('portal submission keeps Arabic RTL localized labels', async () => {
  const html = renderToStaticMarkup(
    React.createElement(PortalSubmissionScreen, { locale: 'ar', state: 'validation' }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(portalSubmissionText.ar.fields.customerName));
  assert.ok(html.includes(portalSubmissionText.ar.fields.attachment));
  assert.ok(html.includes(portalSubmissionText.ar.validation.required));
  const success = renderToStaticMarkup(React.createElement(PortalSubmissionScreen, { locale: 'ar', state: 'success' }));
  assert.ok(success.includes(portalSubmissionText.ar.next.title));
  assert.ok(success.includes(portalSubmissionText.ar.actions.copyReference));
  assert.ok(!success.includes(portalSubmissionText.ar.actions.track));
  assert.equal(success.includes(portalSubmissionText.ar.fields.customerName), false);
  assert.equal(success.includes(portalSubmissionText.ar.fields.description), false);
});

test('portal submission renders safe success reference result', async () => {
  const html = renderToStaticMarkup(
    React.createElement(PortalSubmissionScreen, { locale: 'en', state: 'success', reference: 'CMP-PORTAL-001' }),
  );

  assert.match(html, /Complaint submitted/);
  assert.match(html, /CMP-PORTAL-001/);
  assert.match(html, /What happens next\?/);
  assert.match(html, /Keep the reference number if you contact our team\./);
  assert.match(html, /role="status"/);
  assert.doesNotMatch(html, /name="customerName"|name="description"|Submit complaint/);
  assert.doesNotMatch(html, /\+966500000001|SEEDDEMO00001|audit|DMS|staff PII/i);
});

test('portal submission success keeps reference visible when attachments warn', () => {
  const html = renderToStaticMarkup(
    React.createElement(PortalSubmissionScreen, {
      locale: 'en',
      reference: 'CMS-2026-MAIN-000010',
      state: 'success',
      attachmentWarning: {
        code: 'PORTAL_ATTACHMENT_UPLOAD_FAILED',
        message: 'Complaint submitted, but one or more attachments could not be uploaded.',
        failedCount: 1,
        uploadedCount: 0,
      },
    }),
  );

  assert.match(html, /Complaint submitted/);
  assert.match(html, /CMS-2026-MAIN-000010/);
  assert.match(html, /Some files were not uploaded: 1/);
  assert.doesNotMatch(html, /storageKey|private|credential|provider|bucket|uploadUrl|publicUrl/i);
});

test('portal submission renders loading validation and error states', async () => {
  const loading = renderToStaticMarkup(
    React.createElement(PortalSubmissionScreen, { locale: 'en', state: 'loading' }),
  );
  const validation = renderToStaticMarkup(
    React.createElement(PortalSubmissionScreen, { locale: 'en', state: 'validation' }),
  );
  const error = renderToStaticMarkup(
    React.createElement(PortalSubmissionScreen, { locale: 'en', state: 'error' }),
  );

  assert.match(loading, /Submitting complaint\./);
  assert.match(loading, /disabled=""/);
  assert.match(validation, /Some required fields are missing\./);
  assert.match(validation, /Fill this field\./);
  assert.match(error, /Complaint could not be submitted\. Check the fields and try again\./);
  assert.match(error, /role="alert"/);
});

test('portal submission production route ignores preview query strings', async () => {
  const html = renderToStaticMarkup(
    await PortalSubmissionPage({ searchParams: Promise.resolve({ locale: 'en', state: 'success', reference: 'CMP-FAKE' } as never) }),
  );

  assert.doesNotMatch(html, /Complaint submitted|CMP-FAKE/);
  assert.match(html, /Submit complaint/);
});

test('portal submission submits with server defaults when catalog options are unavailable', async () => {
  const html = renderToStaticMarkup(
    await PortalSubmissionPage({
      fetchImpl: async () => new Response('', { status: 503 }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(html, /Submit complaint/);
  assert.match(html, /name="manualTriage" value="true"/);


  assert.match(html, /Submit complaint/);
  assert.doesNotMatch(html, /name="branchId"|name="categoryId"|name="severity"/);
  assert.doesNotMatch(html, /Service Branch|Vehicle service|Engine noise/);
});

test('portal submission source is public and uses browser-only portal API', () => {
  const source = readFileSync('apps/web/src/components/portal-submission/index.tsx', 'utf8');

  assert.doesNotMatch(source, /localStorage|sessionStorage|document\.cookie|createObjectURL|Blob|download/);
  assert.doesNotMatch(source, /roleCode|principal|branchScope|actorId|ownerId|workflow|password|otp|token|secret|provider/);
  assert.doesNotMatch(source, /audit|DMS|staff PII|internal comments/i);
});

test('portal submission builds backend request without staff authority fields', () => {
  const formData = new FormData();
  formData.set('customerName', ' Faisal Al-Otaibi ');
  formData.set('customerPhone', '+966500000001');
  formData.set('categoryId', 'cat_parent');
  formData.set('subcategoryId', 'cat_engine');
  formData.set('description', ' Engine makes a knocking noise. ');
  formData.set('incidentAt', '2026-06-19');
  formData.set('branchId', 'branch_main');
  formData.set('subject', ' Engine noise ');
  formData.set('severity', 'HIGH');
  formData.set('vehicleRelated', 'on');
  formData.set('vehicleVin', 'SEEDDEMO00001');
  formData.set('actorId', 'usr_staff');
  formData.set('workflow', 'SUBMITTED');
  formData.set('token', 'secret');

  const body = buildPortalComplaintSubmission(formData) as Record<string, unknown>;

  assert.deepEqual(body, {
    customerName: 'Faisal Al-Otaibi', customerPhone: '+966500000001',
    description: 'Engine makes a knocking noise.', incidentAt: '2026-06-19T00:00:00.000Z',
    subject: '', manualTriage: true, vehicleRelated: true, vehicleVin: 'SEEDDEMO00001',
    vehicleBrand: '', vehicleModel: '', odometer: null,
  });
  assert.equal('branchId' in body, false);
  assert.equal('categoryId' in body, false);
  assert.equal('severity' in body, false);
  assert.equal('actorId' in body, false);
  assert.equal('workflow' in body, false);
  assert.equal('token' in body, false);
});

test('portal tracking starts with verification gate and no status timeline', async () => {
  const html = renderToStaticMarkup(await PortalTrackingPage({ searchParams: Promise.resolve({ locale: 'en' }) }));

  assert.match(html, /dir="ltr"/);
  assert.match(html, /Track a complaint/);
  assert.ok(html.includes(portalShellText.en.trust));
  assert.match(html, /aria-current="page"/);
  assert.match(html, /href="\/portal\/track\?locale=ar"/);
  assert.match(html, /Reference number/);
  assert.match(html, /Customer phone/);
  assert.match(html, /Verification code/);
  assert.match(html, /Enter your reference and phone first\. We send a code before showing the complaint status\./);
  assert.doesNotMatch(html, /Public timeline/);
  assert.doesNotMatch(html, /IN_PROGRESS/);
});

test('portal tracking keeps Arabic RTL localized labels', async () => {
  const html = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'ar', reference: portalTrackingText.ar.sample.reference, state: 'requested' }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(portalTrackingText.ar.sections.request));
  assert.ok(html.includes(portalTrackingText.ar.fields.code));
  assert.ok(html.includes(portalTrackingText.ar.states.requested));
});

test('portal tracking proof harness renders verified public status timeline only after verification', async () => {
  const html = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: 'CMP-TRACK-001', state: 'verified' }),
  );

  assert.match(html, /Code accepted\. Your complaint status is shown below\./);
  assert.match(html, /Reference number/);
  assert.match(html, /CMP-TRACK-001/);
  assert.match(html, /Updates you can see/);
  assert.match(html, /Open - /);
  assert.match(html, /In [Pp]rogress - /);
  assert.ok(html.includes(portalTimelineText.en.publicUpdate));
  assert.ok(html.includes(portalTimelineText.en.samplePublicUpdate));
  assert.doesNotMatch(html, /\+966500000001|audit|DMS|staff PII|internal/i);
});

test('portal tracking renders invalid expired error and follow-up states', async () => {
  const invalid = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: portalTrackingText.en.sample.reference, state: 'invalid' }),
  );
  const expired = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: portalTrackingText.en.sample.reference, state: 'expired' }),
  );
  const error = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: portalTrackingText.en.sample.reference, state: 'error' }),
  );
  const followup = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: portalTrackingText.en.sample.reference, state: 'followup' }),
  );
  const attachment = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: portalTrackingText.en.sample.reference, state: 'attachment' }),
  );
  const closed = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: portalTrackingText.en.sample.reference, state: 'closed' }),
  );

  assert.match(invalid, /Code did not match\. Check the reference and code, then try again\./);
  assert.match(expired, /Code expired\. Send a new code\./);
  assert.match(error, /Tracking could not be loaded\. Refresh and try again\./);
  assert.match(error, /role="alert"/);
  assert.match(followup, /Follow-up sent\. Staff can review it now\./);
  assert.match(followup, /Add more information/);
  assert.match(followup, /Please add the missing service invoice\./);
  assert.match(attachment, /File uploaded\. Staff can review it now\./);
  assert.match(attachment, /Add files/);
  assert.match(attachment, /Images and PDFs up to 10 MB/);
  assert.match(closed, /This complaint is closed, so follow-up is no longer available\./);
  assert.match(closed, /disabled=""/);
});

test('portal tracking has step-specific validation and load errors', () => {
  const requestValidation = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: portalTrackingText.en.sample.reference, state: 'requestValidation' }),
  );
  const requestError = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: portalTrackingText.en.sample.reference, state: 'requestError' }),
  );
  const codeValidation = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: portalTrackingText.en.sample.reference, state: 'codeValidation' }),
  );
  const trackingError = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: portalTrackingText.en.sample.reference, state: 'trackingError' }),
  );

  assert.match(requestValidation, /Enter the reference number and phone to send a code\./);
  assert.match(requestError, /Code could not be sent\. Check the reference and phone, then try again\./);
  assert.match(codeValidation, /Enter the code sent to the complaint phone\./);
  assert.match(trackingError, /Code accepted, but the status did not load\. Refresh and try again\./);
});

test('portal tracking source does not render secrets or private data paths', () => {
  const source = readFileSync('apps/web/src/components/portal-tracking/index.tsx', 'utf8');
  const followUpSource = readFileSync('apps/web/src/components/portal-tracking/follow-up-panel.tsx', 'utf8');
  const combined = `${source}\n${followUpSource}`;

  assert.doesNotMatch(combined, /localStorage|sessionStorage|document\.cookie|console\.|createObjectURL|Blob|download/);
  assert.doesNotMatch(combined, /roleCode|principal|branchScope|actorId|ownerId|workflow|password|secret|provider/);
  assert.doesNotMatch(combined, /audit|DMS|staff PII|internal comments|unrelated|storageKey|uploadUrl|publicUrl/i);
});

test('portal tracking production route ignores query proof state bypass', async () => {
  const html = renderToStaticMarkup(
    await PortalTrackingPage({ searchParams: Promise.resolve({ locale: 'en', state: 'verified', reference: 'CMP-BYPASS' }) }),
  );

  assert.match(html, /Track a complaint/);
  assert.doesNotMatch(html, /Public timeline/);
  assert.match(html, /value="CMP-BYPASS"/);
  assert.doesNotMatch(html, /IN_PROGRESS/);
  assert.doesNotMatch(html, /Add follow-up/);
});

test('portal tracking renders no challenge or session material in proof states', async () => {
  const html = renderToStaticMarkup(
    React.createElement(PortalTrackingPreview, { locale: 'en', reference: 'CMP-TRACK-001', state: 'verified' }),
  );

  assert.doesNotMatch(html, /verificationId|sessionToken|portal_token|ver_1|otpHash|sessionHash|123456/i);
});

test('portal survey renders bounded accessible rating controls', async () => {
  const html = renderToStaticMarkup(await PortalSurveyPage({ searchParams: Promise.resolve({ locale: 'en', key: 'survey_key' }) }));

  assert.match(html, /dir="ltr"/);
  assert.match(html, /Customer satisfaction survey/);
  assert.ok(html.includes(portalShellText.en.trust));
  assert.match(html, /href="\/portal\/survey\?locale=ar&amp;key=survey_key"/);
  assert.match(html, /This survey link can be used once/);
  assert.equal(html.match(/type="radio"/g)?.length, 5);
  assert.match(html, /aria-label="1 - Very dissatisfied"/);
  assert.match(html, /aria-label="5 - Very satisfied"/);
  assert.match(html, /Optional comment/);
  assert.match(html, /Submit survey/);
  assert.doesNotMatch(html, /checked=""/);
  assert.doesNotMatch(html, /The issue was resolved clearly/);
});

test('portal survey missing key renders invalid-link terminal state', async () => {
  const html = renderToStaticMarkup(await PortalSurveyPage({ searchParams: Promise.resolve({ locale: 'en' }) }));

  assert.match(html, /Survey link is missing/);
  assert.match(html, /Open the survey from the link sent for your complaint/);
  assert.match(html, /Track complaint/);
  assert.match(html, /role="alert"/);
  assert.doesNotMatch(html, /Submit survey/);
  assert.doesNotMatch(html, /type="radio"/);
});

test('portal survey keeps Arabic RTL localized labels', async () => {
  const html = renderToStaticMarkup(
    React.createElement(PortalSurveyScreen, { locale: 'ar', state: 'validation' }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(portalSurveyText.ar.title));
  assert.ok(html.includes(portalSurveyText.ar.fields.rating));
  assert.ok(html.includes(portalSurveyText.ar.ratingLabels[4]));
  assert.ok(html.includes(portalSurveyText.ar.states.validation));
});

test('portal survey renders success without preserving comment details', async () => {
  const html = renderToStaticMarkup(
    React.createElement(PortalSurveyScreen, { locale: 'en', state: 'success' }),
  );

  assert.match(html, /Survey submitted/);
  assert.match(html, /Thank you\. Your rating was saved for this complaint\./);
  assert.match(html, /Track complaint/);
  assert.match(html, /role="status"/);
  assert.doesNotMatch(html, /The issue was resolved clearly|audit|DMS|staff PII/i);
});

test('portal survey used and expired states prevent resubmission', async () => {
  const used = renderToStaticMarkup(React.createElement(PortalSurveyScreen, { locale: 'en', state: 'used' }));
  const expired = renderToStaticMarkup(
    React.createElement(PortalSurveyScreen, { locale: 'en', state: 'expired' }),
  );

  assert.match(used, /This survey link was already used/);
  assert.match(used, /Only one survey can be sent for this link/);
  assert.match(expired, /This survey link has expired/);
  assert.match(expired, /The survey is no longer available/);
  assert.doesNotMatch(used, /Submit survey/);
  assert.doesNotMatch(expired, /Submit survey/);
});

test('portal survey Arabic terminal states render complete cards', async () => {
  for (const state of ['used', 'expired', 'missing'] as const) {
    const html = renderToStaticMarkup(React.createElement(PortalSurveyScreen, { locale: 'ar', state }));
    assert.ok(html.includes(portalSurveyText.ar.terminal[state].title));
    assert.ok(html.includes(portalSurveyText.ar.terminal[state].body));
    assert.ok(html.includes(portalSurveyText.ar.actions.trackComplaint));
    assert.match(html, /role="alert"/);
    assert.doesNotMatch(html, /type="radio"/);
    assert.doesNotMatch(html, /Submit survey/);
  }
});

test('portal survey renders validation loading and error states', async () => {
  const validation = renderToStaticMarkup(
    React.createElement(PortalSurveyScreen, { locale: 'en', state: 'validation' }),
  );
  const loading = renderToStaticMarkup(
    React.createElement(PortalSurveyScreen, { locale: 'en', state: 'loading' }),
  );
  const error = renderToStaticMarkup(React.createElement(PortalSurveyScreen, { locale: 'en', state: 'error' }));

  assert.match(validation, /Choose a rating from 1 to 5\./);
  assert.match(loading, /Submitting survey\./);
  assert.match(loading, /disabled=""/);
  assert.match(error, /Survey could not be submitted\. Try again\./);
  assert.match(error, /role="alert"/);
});

test('portal survey source does not render tokens or private data paths', () => {
  const source = readFileSync('apps/web/src/components/portal-survey/index.tsx', 'utf8');

  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie|createObjectURL|Blob|download/);
  assert.doesNotMatch(source, /token|session|verification|roleCode|principal|branchScope|actorId|ownerId|workflow|password|secret|provider/i);
  assert.doesNotMatch(source, /audit|DMS|staff PII|internal comments|unrelated/i);
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' }, status });
}

function publicPortalOptions() {
  return {
    branches: [{ id: 'branch_service', nameEn: 'Service Branch', nameAr: 'فرع الصيانة' }],
    departments: [{ id: 'dep_vehicle', nameEn: 'Service', nameAr: 'الصيانة', branchId: 'branch_service' }],
    categories: [
      { id: 'cat_vehicle', nameEn: 'Vehicle service', nameAr: 'خدمة المركبة', departmentId: null, branchId: null },
      { id: 'cat_engine', nameEn: 'Engine noise', nameAr: 'صوت المحرك', departmentId: 'dep_vehicle', branchId: null },
    ],
    severities: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
  };
}

function employeeTodayEmpty() {
  return { dueToday: [], overdue: [], overduePromises: [], assignedToMe: [], waitingOnMe: [] };
}

function reportCatalogFixture() {
  return {
    items: [
      { id: 'RPT-002', name: 'Overdue complaints', users: 'Managers', requiredFilters: ['branch', 'owner', 'severity'], status: 'DEFERRED', signoffRequired: true, exportable: false, unavailableReason: 'Deferred pending business signoff.' },
      { id: 'RPT-001', name: 'Open complaints summary', users: 'Managers', requiredFilters: ['date', 'branch', 'category', 'severity', 'owner'], status: 'DELIVERED', signoffRequired: false, exportable: true, unavailableReason: null },
      { id: 'RPT-017', name: 'Audit activity report', users: 'Admin', requiredFilters: ['actor', 'action', 'date', 'target'], status: 'DELIVERED', signoffRequired: false, exportable: true, unavailableReason: null },
    ],
  };
}

function managerRollupEmpty() {
  return {
    overdueByEmployee: [],
    dueToday: [],
    overduePromises: [],
    stuck: [],
    workloadByAssignee: [],
    escalated: [],
    promiseKpi: { openPromiseCount: 0, overduePromiseCount: 0 },
  };
}

function dealHandoffEmpty() {
  return {
    byStage: ['LEAD', 'BOOKING', 'PAYMENT', 'FINANCE', 'INSURANCE', 'REGISTRATION', 'PDI', 'DELIVERY', 'POST_DELIVERY'].map((stage) => ({ stage, count: 0, deals: [] })),
    stuck: [],
    currentHolder: [],
  };
}

function taskFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: 'task_base',
    title: 'Base task',
    ownerId: 'usr_owner',
    assigneeId: 'usr_staff',
    dueAt: '2026-06-20T12:00:00.000Z',
    status: 'OPEN',
    nextAction: { what: 'Call customer', whoId: 'usr_staff', when: '2026-06-20T13:00:00.000Z' },
    isCustomerPromise: false,
    visibility: 'PARTICIPANTS',
    confidentialityLevel: 'NORMAL',
    links: [],
    participantUserIds: ['usr_owner', 'usr_staff'],
    displayTimeZone: 'Asia/Riyadh',
    createdAt: '2026-06-19T08:00:00.000Z',
    updatedAt: '2026-06-20T09:00:00.000Z',
    ...overrides,
  };
}

function dealFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: 'deal_base',
    title: 'Base deal',
    branchId: 'branch_main',
    branchName: 'Main Branch',
    ownerId: 'usr_owner',
    ownerName: 'Deal Owner',
    currentHolderId: 'usr_sales',
    currentHolderName: 'Sales Holder',
    stage: 'BOOKING',
    stageDueAt: '2026-06-20T12:00:00.000Z',
    blocker: null,
    delayAgeMinutes: 90,
    createdAt: '2026-06-19T08:00:00.000Z',
    updatedAt: '2026-06-20T09:00:00.000Z',
    ...overrides,
  };
}

function confidentialCaseFixture(overrides: Record<string, unknown> = {}) {
  return {
    case: {
      id: 'case_hr_1',
      type: 'EMPLOYEE_GRIEVANCE',
      status: 'IN_PROGRESS',
      lifecycleStatus: 'HR_REVIEW',
      confidentialityLevel: 'CONFIDENTIAL',
      branchId: 'branch_main',
      branchName: 'Main Branch',
      ownerId: 'usr_hr',
      ownerName: 'HR Owner',
      subject: 'Workplace grievance',
      descriptionEn: 'Confidential HR review',
      descriptionAr: null,
      links: [{ entityType: 'EMPLOYEE', entityId: 'usr_employee' }],
      createdAt: '2026-06-20T08:00:00.000Z',
      updatedAt: '2026-06-20T09:00:00.000Z',
    },
    taskLink: { entityType: 'CASE', entityId: 'case_hr_1' },
    capaActions: [],
    restrictedNotes: [{ id: 'note_hr_1', authorId: 'usr_hr', body: 'Private HR note', createdAt: '2026-06-20T08:10:00.000Z' }],
    repeatIssue: { isRepeat: false, rootCauses: [] },
    events: [{ type: 'CASE_CREATED', occurredAt: '2026-06-20T08:00:00.000Z' }],
    ...overrides,
  };
}

function complaintDetailFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: 'cmp_fixture',
    referenceNumber: 'CMP-FIXTURE-001',
    status: 'IN_PROGRESS',
    severity: 'LOW',
    subject: 'Fixture complaint',
    branchId: 'branch_fixture',
    displayTimeZone: 'Asia/Riyadh',
    categoryId: 'cat_fixture',
    categoryName: 'Service',
    categoryNameAr: 'الخدمة',
    ownerId: null,
    ownerName: null,
    createdAt: '2026-06-18T00:00:00.000Z',
    updatedAt: '2026-06-19T00:00:00.000Z',
    description: 'Fixture complaint detail.',
    incidentAt: '2026-06-17T00:00:00.000Z',
    customer: { id: 'cust_fixture', name: 'Fixture Customer', phone: null, identifier: null, source: 'LOCAL' },
    customerSource: 'LOCAL',
    manualCustomer: false,
    vehicleRelated: false,
    vehicle: null,
    vehicleSource: null,
    manualVehicle: false,
    vehicleDataUnavailableReason: null,
    allowedActions: [],
    statusHistory: [{ id: 'hist_fixture', fromStatus: null, toStatus: 'IN_PROGRESS', action: null, actorId: null, actorRole: null, requestSource: 'STAFF', reason: null, correlationId: null, createdAt: '2026-06-19T00:00:00.000Z' }],
    caseSummary: null,
    ...overrides,
  };
}

function complaintDetailViewFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: 'cmp_fixture',
    reference: 'CMP-FIXTURE-001',
    status: 'IN_PROGRESS',
    severity: 'LOW',
    subject: 'Fixture complaint',
    assignee: null,
    branch: 'Fixture Branch',
    displayTimeZone: 'Asia/Riyadh',
    categoryName: 'Service',
    categoryNameAr: 'الخدمة',
    updatedAt: '2026-06-19T00:00:00.000Z',
    nextAction: 'Review customer update',
    slaState: 'ON_TRACK',
    slaDueAt: null,
    slaPercentElapsed: null,
    customer: { id: 'cust_fixture', name: 'Fixture Customer', phone: null, identifier: null, source: 'LOCAL' },
    customerSource: 'LOCAL',
    manualCustomer: false,
    vehicleRelated: false,
    vehicle: null,
    vehicleSource: null,
    manualVehicle: false,
    vehicleDataUnavailableReason: null,
    allowedActions: [],
    timeline: [],
    case: null,
    caseTimeline: [],
    capaActions: [],
    communicationTimeline: [
      { id: 'tl_public', type: 'COMMENT', createdAt: '2026-06-19T09:00:00.000Z', actor: { id: 'usr_1', name: 'CR Officer', role: 'CR_OFFICER' }, visibility: 'PUBLIC', customerVisible: true, summary: 'Customer update sent.', body: 'We are reviewing your complaint.' },
      { id: 'tl_internal', type: 'COMMENT', createdAt: '2026-06-19T08:00:00.000Z', actor: { id: 'usr_2', name: 'Manager', role: 'CR_MANAGER' }, visibility: 'INTERNAL', customerVisible: false, summary: 'Internal review started.', body: 'Check service visit notes.' },
    ],
    ...overrides,
  };
}

function workQueueHtml(html: string): string {
  return html.match(/aria-label="Cases"[\s\S]*?aria-label="Complaint detail"/)?.[0] ?? '';
}

function principal(overrides: { permissions?: string[]; roleCode?: string; branchId?: string | null } = {}) {
  const roleCode = overrides.roleCode ?? 'CR_OFFICER';
  return {
    sessionId: 'ses_test',
    userId: 'usr_test',
    email: 'staff@cms-auto.test',
    nameEn: 'Staff User',
    nameAr: 'موظف',
    roleCode,
    permissions: overrides.permissions ?? permissionsForRole(roleCode),
    branchId: overrides.branchId ?? 'branch_main',
  };
}

function permissionsForRole(roleCode: string): string[] {
  if (roleCode === 'ADMIN') return ['STAFF_LOGIN', 'COMPLAINT_CREATE', 'COMPLAINT_ASSIGN', 'REPORT_VIEW', 'REPORT_EXPORT', 'AUDIT_VIEW', 'USERS_MANAGE', 'ROLES_MANAGE', 'MASTER_DATA_MANAGE', 'NOTIFICATIONS_MANAGE'];
  if (roleCode === 'CR_MANAGER' || roleCode === 'BRANCH_MANAGER') return ['STAFF_LOGIN', 'COMPLAINT_CREATE', 'COMPLAINT_ASSIGN', 'REPORT_VIEW', 'REPORT_EXPORT'];
  if (roleCode === 'MGMT_READONLY') return ['STAFF_LOGIN', 'REPORT_VIEW'];
  return ['STAFF_LOGIN', 'COMPLAINT_CREATE', 'REPORT_VIEW'];
}

test('staff shell exposes password reset entry points', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en' }) }));
  const source = readFileSync('apps/web/src/app/staff-shell-panels.tsx', 'utf8');

  assert.match(html, /Password reset/);
  assert.match(html, /Forgot password\?/);
  assert.match(html, /Use reset token/);
  assert.match(source, /action=\{loginStaffAction\}/);
  assert.match(source, /action=\{logoutStaffAction\}/);
  assert.doesNotMatch(source, /type="button"/);
});

test('staff route layout exposes server-action logout', () => {
  const source = readFileSync('apps/web/src/app/(staff)/layout.tsx', 'utf8');

  assert.match(source, /logoutStaffAction/);
  assert.match(source, /action=\{logoutStaffAction\}/);
  assert.match(source, /name="locale"/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|document\.cookie/);
});

test('password reset request state uses generic safe messaging', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', reset: 'requested' }) }),
  );

  assert.match(html, /If the account can reset a password, instructions will be sent\./);
  assert.match(html, /name="identifier"/);
  assert.match(html, /type="submit"/);
  assert.doesNotMatch(html, /inactive/i);
  assert.doesNotMatch(html, /locked/i);
  assert.doesNotMatch(html, /not found/i);
});

test('password reset token state renders token and new-password inputs', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', reset: 'token' }) }),
  );
  const source = readFileSync('apps/web/src/components/password-reset/index.tsx', 'utf8');

  assert.match(html, /name="resetToken"/);
  assert.match(html, /name="newPassword"/);
  assert.match(html, /autoComplete="off"/);
  assert.match(html, /autoComplete="new-password"/);
  assert.doesNotMatch(source, /defaultValue/);
});

test('password reset route renders generic network error state', async () => {
  const html = renderToStaticMarkup(
    await PasswordResetPage({ searchParams: Promise.resolve({ locale: 'en', reset: 'error' }) }),
  );

  assert.match(html, /Password reset could not be completed\. Try again\./);
  assert.match(html, /role="alert"/);
});

test('password reset result states stay generic', async () => {
  const success = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', reset: 'success' }) }),
  );
  const invalid = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', reset: 'invalid' }) }),
  );

  assert.match(success, /Password reset complete\. Sign in with the new password\./);
  assert.match(invalid, /Reset link is invalid or expired\. Request a new reset link\./);
  assert.doesNotMatch(invalid, /consumed/i);
  assert.doesNotMatch(invalid, /token (?:already )?used|already consumed/i);
});

test('Arabic password reset UI keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', reset: 'token' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.reset.title));
  assert.ok(html.includes(staffShellText.ar.reset.token));
  assert.ok(html.includes(staffShellText.ar.reset.newPassword));
});

test('password reset UI source does not use browser token storage', () => {
  const pageSource = readFileSync('apps/web/src/app/page.tsx', 'utf8');
  const resetSource = readFileSync('apps/web/src/components/password-reset/index.tsx', 'utf8');
  const actionsSource = readFileSync('apps/web/src/lib/staff-auth-actions.ts', 'utf8');
  const source = `${pageSource}\n${resetSource}\n${actionsSource}`;

  assert.doesNotMatch(source, /localStorage|sessionStorage|document\.cookie/);
});

test('password reset route renders English request and token states', async () => {
  const request = renderToStaticMarkup(
    await PasswordResetPage({ searchParams: Promise.resolve({ locale: 'en', reset: 'request' }) }),
  );
  const token = renderToStaticMarkup(
    await PasswordResetPage({ searchParams: Promise.resolve({ locale: 'en', reset: 'token' }) }),
  );

  assert.match(request, /Password reset/);
  assert.match(request, /name="identifier"/);
  assert.match(request, /autoComplete="username"/);
  assert.match(request, /type="submit"/);
  assert.match(token, /name="resetToken"/);
  assert.match(token, /autoComplete="off"/);
  assert.match(token, /name="newPassword"/);
  assert.match(token, /autoComplete="new-password"/);
});

test('password reset route keeps safe success and invalid states', async () => {
  const success = renderToStaticMarkup(
    await PasswordResetPage({ searchParams: Promise.resolve({ locale: 'en', reset: 'success' }) }),
  );
  const invalid = renderToStaticMarkup(
    await PasswordResetPage({ searchParams: Promise.resolve({ locale: 'en', reset: 'invalid' }) }),
  );

  assert.match(success, /Password reset complete\. Sign in with the new password\./);
  assert.match(success, /role="status"/);
  assert.match(invalid, /Reset link is invalid or expired\. Request a new reset link\./);
  assert.match(invalid, /role="alert"/);
  assert.doesNotMatch(invalid, /consumed|used|inactive|locked/i);
});

test('password reset route keeps Arabic RTL localized labels', async () => {
  const html = renderToStaticMarkup(
    await PasswordResetPage({ searchParams: Promise.resolve({ locale: 'ar', reset: 'token' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.reset.title));
  assert.ok(html.includes(staffShellText.ar.reset.token));
  assert.ok(html.includes(staffShellText.ar.reset.newPassword));
});

test('staff dashboard summary shows the operational golden screen', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', role: 'staff', session: 'signed-in' }) }),
  );

  assert.match(html, /Open cases/);
  assert.match(html, /Approaching the SLA target/);
  assert.match(html, /Past the expected completion time/);
  assert.match(html, /Average days/);
  assert.match(html, /Team workload is not available for your role/);
});

test('admin dashboard summary shows all operational cards', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', role: 'admin', session: 'signed-in' }) }),
  );

  assert.match(html, /Open cases/);
  assert.match(html, /Approaching the SLA target/);
  assert.match(html, /Past the expected completion time/);
  assert.match(html, /Closed cases/);
  assert.match(html, /Average days/);
});

test('management dashboard summary shows operational cards and team workload', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', role: 'management', session: 'signed-in' }) }),
  );

  assert.match(html, /Open cases/);
  assert.match(html, /Past the expected completion time/);
  assert.match(html, /Closed cases/);
  assert.match(html, /Average days/);
  assert.match(html, /Approaching the SLA target/);
  assert.match(html, /Sara Khaled/);
});

test('Arabic dashboard summary keeps RTL localized card labels', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', role: 'admin', session: 'signed-in' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.dashboard.cards.open[0]));
  assert.ok(html.includes(staffShellText.ar.dashboard.cards.closed[0]));
  assert.ok(html.includes(staffShellText.ar.dashboard.cards.averageTat[0]));
});

test('dashboard summary preview states render loading empty and error messages', async () => {
  const loading = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ dashboard: 'loading' }) }),
  );
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ dashboard: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ dashboard: 'error' }) }));

  assert.match(loading, /Loading work overview\./);
  assert.match(empty, /No work is waiting right now\./);
  assert.match(error, /Work overview could not be loaded\. Refresh the page or sign in again\./);
  assert.match(error, /role="alert"/);
});

test('dashboard summary renders real backend values through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).endsWith('/auth/me')) return jsonResponse({ user: principal({ roleCode: 'ADMIN', branchId: null }) });
    return jsonResponse({
      summary: {
        openComplaints: 42,
        overdueComplaints: 7,
        slaWarningComplaints: 9,
        closedComplaints: 30,
        averageTatHours: 36,
      },
    });
  };
  const html = renderToStaticMarkup(
    await StaffShellPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }),
    }),
  );

  const dashboardCall = calls.find((call) => String(call.input).endsWith('/reports/dashboard'));
  assert.ok(dashboardCall);
  assert.deepEqual(dashboardCall.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session',
  });
  assert.match(html, />42</);
  assert.match(html, />7 complaints</);
  assert.match(html, />9 complaints</);
  assert.match(html, />30</);
  assert.match(html, />1.5</);
  assert.doesNotMatch(html, />56</);
});

test('dashboard summary keeps preview fallback when backend denies the session', async () => {
  const fetchImpl: typeof fetch = async (input) => {
    if (String(input).endsWith('/auth/me')) return jsonResponse({ user: principal({ roleCode: 'CR_OFFICER' }) });
    return jsonResponse({ error: { code: 'RBAC_FORBIDDEN' } }, 403);
  };
  const html = renderToStaticMarkup(
    await StaffShellPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }),
    }),
  );

  assert.match(html, />56</);
  assert.doesNotMatch(html, />42</);
});

test('work queue renders localized headers filters and pagination', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en' }) }));

  assert.match(html, /Reference/);
  assert.match(html, /Severity/);
  assert.match(html, /Owner/);
  assert.match(html, /Due status/);
  assert.match(html, /Use Due status to find late or nearly late cases first\./);
  assert.match(html, /Next action/);
  assert.match(html, /Status/);
  assert.match(html, /Branch/);
  assert.match(html, /Search/);
  assert.match(html, /Page 1/);
  assert.match(html, /Previous/);
  assert.match(html, /Next/);
});

test('work queue source has no fallback complaint rows or private data paths', async () => {
  const source = readFileSync('apps/web/src/app/work-queue.tsx', 'utf8');

  assert.doesNotMatch(source, /CMP-2026-/);
  assert.doesNotMatch(source, /[\w.-]+@[\w.-]+/);
  assert.doesNotMatch(source, /\b\+?\d{10,}\b/);
  assert.doesNotMatch(source, /VIN|audit|internal comment|portal|document\.cookie|localStorage|sessionStorage|fetch\(/i);
  assert.match(source, /STATUS_OPTIONS/);
  assert.match(source, /SEVERITY_OPTIONS/);
  assert.match(source, /filters\[key\]\.map/);
});

test('Arabic work queue keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar' }) }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.workQueue.headers[0]));
  assert.ok(html.includes(staffShellText.ar.workQueue.filters.severity));
  assert.ok(html.includes(`${staffShellText.ar.workQueue.pagination.page} 1`));
});

test('work queue preview states render loading empty error success and conflict messages', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ queue: 'loading' }) }));
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ queue: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ queue: 'error' }) }));
  const success = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ queue: 'success' }) }));
  const conflict = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ queue: 'conflict' }) }));

  assert.match(loading, /Loading cases\./);
  assert.match(loading, /role="status"/);
  assert.match(empty, /No cases match these filters\./);
  assert.match(empty, /role="status"/);
  assert.match(error, /Cases could not be loaded\. Refresh the page or sign in again\./);
  assert.match(error, /role="alert"/);
  assert.match(success, /Cases refreshed\./);
  assert.match(success, /role="status"/);
  assert.match(conflict, /Case data changed\. Reload before continuing\./);
  assert.match(conflict, /role="alert"/);
});

test('work queue renders real complaint rows through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).endsWith('/auth/me')) return jsonResponse({ user: principal({ roleCode: 'CR_OFFICER' }) });
    if (String(input).includes('/complaints/search')) {
      return jsonResponse({
        items: [{
          id: 'cmp_real_1',
          referenceNumber: 'CMP-QUEUE-001',
          status: 'IN_PROGRESS',
          severity: 'HIGH',
          subject: 'Engine noise',
          branchId: 'branch_main',
          branchName: 'Main Branch',
          displayTimeZone: 'Asia/Riyadh',
          ownerId: 'usr_owner',
          ownerName: 'Owner User',
          createdAt: '2026-06-18T00:00:00.000Z',
          updatedAt: '2026-06-19T09:30:00.000Z',
        }],
      });
    }
    return jsonResponse({ error: { code: 'RBAC_FORBIDDEN' } }, 403);
  };
  const html = renderToStaticMarkup(
    await StaffShellPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ role: 'admin', session: 'signed-in' }),
    }),
  );

  const queueCall = calls.find((call) => String(call.input).includes('/complaints/search'));
  assert.ok(queueCall);
  assert.equal(String(queueCall.input), 'http://localhost:3000/complaints/search?limit=11&offset=0');
  assert.doesNotMatch(String(queueCall.input), /role|actor|workflow|branchId/i);
  assert.deepEqual(queueCall.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session',
  });
  assert.match(html, /CMP-QUEUE-001/);
  assert.match(html, /Engine noise/);
  assert.match(html, /IN_PROGRESS/);
  assert.match(html, /HIGH/);
  assert.match(html, /Owner User/);
  assert.match(html, /Main Branch/);
  assert.doesNotMatch(html, /usr_owner|branch_main/);
  assert.match(html, /Jun 19, 2026/);
  assert.doesNotMatch(html, /@|\+?\d{10,}/);
});

test('work queue renders empty state when backend denies queue read', async () => {
  const fetchImpl: typeof fetch = async (input) => {
    if (String(input).endsWith('/auth/me')) return jsonResponse({ user: principal({ roleCode: 'CR_OFFICER' }) });
    return jsonResponse({ error: { code: 'RBAC_FORBIDDEN' } }, 403);
  };
  const html = renderToStaticMarkup(
    await StaffShellPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }),
    }),
  );

  assert.match(html, /No cases match these filters\./);
  assert.match(html, /role="status"/);
  assert.doesNotMatch(workQueueHtml(html), /CMP-2026-/);
  assert.doesNotMatch(html, /CMP-QUEUE-001/);
});

test('staff shell keeps responsive layout classes for dashboard and queue', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', role: 'admin', session: 'signed-in' }) }),
  );

  assert.match(html, /lg:sticky lg:top-0 lg:h-screen/);
  assert.match(html, /lg:h-screen/);
  assert.match(html, /md:grid-cols-3/);
  assert.match(html, /min-w-0 flex-1 w-full max-w-full overflow-x-hidden/);
  assert.match(html, /md:grid-cols-5/);
  assert.match(html, /overflow-x-auto/);
  assert.match(html, /min-width:58rem/);
});

test('English and Arabic render dashboard and queue labels together', async () => {
  const english = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', role: 'admin' }) }),
  );
  const arabic = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', role: 'admin' }) }),
  );

  assert.match(english, /dir="ltr"/);
  assert.ok(english.includes(staffShellText.en.dashboard.cards.open[0]));
  assert.ok(english.includes(staffShellText.en.workQueue.headers[0]));
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(staffShellText.ar.dashboard.cards.open[0]));
  assert.ok(arabic.includes(staffShellText.ar.workQueue.headers[0]));
});

test('complaint detail workspace renders core regions and safe placeholders', async () => {
  const detail = complaintDetailViewFixture() as never;
  const html = ['work', 'communication', 'details'].map((initialTab) => renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { detail, initialTab: initialTab as never, locale: 'en' }))).join('');

  assert.match(html, /Complaint detail/);
  assert.match(html, /Complaint facts/);
  assert.match(html, /Customer data/);
  assert.match(html, /Vehicle data/);
  assert.match(html, /Responsible staff and due status/);
  assert.match(html, /Case communication/);
  assert.match(html, /Latest updates/);
  assert.match(html, /Customer visible means the customer can see it\./);
  assert.match(html, /Internal only means staff only\./);
  assert.match(html, /Survey results/);
  assert.match(html, /Internal comments/);
  assert.match(html, /Public updates/);
  assert.match(html, /Attachments/);
  assert.match(html, /Related complaints/);
  assert.match(html, /Current responsible staff/);
  assert.ok(html.includes(complaintTabsText.en.deadlineState));
  assert.match(html, /Fixture Customer/);
  assert.match(html, /None/);
});

test('redirected public complaint shows submitted car below customer-name subject', () => {
  const detail = complaintDetailViewFixture({
    subject: 'WALEED ALETAYWI', customer: { id: 'cust_fixture', name: 'WALEED ALETAYWI', phone: null, identifier: null, source: 'MANUAL' },
    vehicleRelated: true, vehicle: null, submittedVehicle: { make: 'BYD', model: 'BYD Yuan Plus EV CCC', vin: 'LGX00000000000001' },
    vehicleDataUnavailableReason: 'Vehicle identity requires staff verification',
  }) as never;
  const html = renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { detail, initialTab: 'details', locale: 'en' }));
  assert.match(html, /WALEED ALETAYWI/);
  const vehicleSection = html.slice(html.indexOf('Vehicle data'));
  assert.match(vehicleSection, /BYD BYD Yuan Plus EV CCC/);
  assert.match(vehicleSection, /LGX00000000000001/);
  assert.match(vehicleSection, /Vehicle identity requires staff verification/);
  const rail = renderToStaticMarkup(React.createElement(ContextRail, { detail, locale: 'en', t: complaintDetailText.en }));
  const railVehicle = rail.slice(rail.indexOf('Vehicle data'));
  assert.match(railVehicle, /BYD BYD Yuan Plus EV CCC/);
  assert.match(railVehicle, /LGX00000000000001/);
  assert.match(railVehicle, /Vehicle identity requires staff verification/);
});

test('Arabic complaint detail workspace keeps RTL localized labels', async () => {
  const detail = complaintDetailViewFixture({ allowedActions: ['ACCEPT_INTAKE'], nextAction: null, slaPercentElapsed: undefined }) as never;
  const html = ['work', 'communication', 'details'].map((initialTab) => renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { detail, initialTab: initialTab as never, locale: 'ar' }))).join('');

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(complaintDetailText.ar.title));
  assert.ok(html.includes(complaintTabsText.ar.work));
  assert.ok(html.includes(complaintTabsText.ar.communication));
  assert.ok(html.includes(complaintTabsText.ar.details));
  assert.ok(html.includes(complaintTabsText.ar.deadlineState));
  assert.ok(html.includes(complaintDetailText.ar.sections.survey));
  assert.ok(html.includes(complaintDetailText.ar.sections.internalComments));
  assert.ok(html.includes(complaintDetailText.ar.badges.public));
  assert.ok(html.includes(complaintDetailText.ar.timelineLegend.latest));
  assert.ok(html.includes(complaintRelationsText.ar.title));
  assert.ok(html.includes((complaintDetailText.ar.workflow.actionLabels as Record<string, string>).ACCEPT_INTAKE));
  assert.doesNotMatch(html, /Accept Intake|ACCEPT_INTAKE|undefined%|Review customer update/);
});

test('complaint detail route renders localized error shell when detail is unavailable', async () => {
  const english = renderToStaticMarkup(
    await ComplaintDetailPage({ cookieHeader: '', params: Promise.resolve({ id: 'cmp_1' }), searchParams: Promise.resolve({ locale: 'en' }) }),
  );
  const arabic = renderToStaticMarkup(
    await ComplaintDetailPage({ cookieHeader: '', params: Promise.resolve({ id: 'cmp_1' }), searchParams: Promise.resolve({ locale: 'ar', workflow: 'validation' }) }),
  );
  const reportReturn = renderToStaticMarkup(
    await ComplaintDetailPage({ cookieHeader: '', params: Promise.resolve({ id: 'cmp_1' }), searchParams: Promise.resolve({ locale: 'en', returnTo: 'reports' }) }),
  );

  assert.match(english, /Complaint detail/);
  assert.match(english, /You do not have permission to view this case\./);
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(complaintDetailText.ar.title));
  assert.ok(arabic.includes(complaintDetailText.ar.states.denied));
  assert.match(reportReturn, /href="\/reports\?locale=en"/);
});

test('complaint detail workspace preview states render loading empty and error messages', async () => {
  const loading = renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { locale: 'en', state: 'loading' }));
  const empty = renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { locale: 'en', state: 'empty' }));
  const error = renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { locale: 'en', state: 'error' }));
  const denied = renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { locale: 'en', state: 'denied' }));
  const notFound = renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { locale: 'en', state: 'notFound' }));

  assert.match(loading, /Loading complaint detail\./);
  assert.match(empty, /Select a complaint from Cases to view its details\./);
  assert.match(error, /Complaint detail could not be loaded\. Refresh the page or open the case again\./);
  assert.match(denied, /You do not have permission to view this case\./);
  assert.match(notFound, /This case was not found\./);
  assert.match(error, /role="alert"/);
});

test('complaint detail route renders real backend facts through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).endsWith('/complaints/cmp%2Fdetail')) {
      return jsonResponse({
        complaint: {
          id: 'cmp/detail',
          referenceNumber: 'CMP-DETAIL-001',
          status: 'IN_PROGRESS',
          severity: 'HIGH',
          subject: 'Engine noise',
          branchId: 'branch_main',
          displayTimeZone: 'Asia/Riyadh',
          categoryId: 'cat_engine',
          categoryName: 'Engine',
          categoryNameAr: 'المحرك',
          ownerId: 'usr_owner',
          createdAt: '2026-06-18T00:00:00.000Z',
          updatedAt: '2026-06-19T09:30:00.000Z',
          description: 'Scoped complaint detail.',
          incidentAt: '2026-06-17T00:00:00.000Z',
          customer: {
            id: 'cust_detail',
            name: 'Faisal Al-Otaibi',
            phone: '+966500000002',
            identifier: 'CUST-DETAIL-001',
            source: 'DMS',
          },
          customerSource: 'DMS',
          manualCustomer: false,
          vehicleRelated: true,
          vehicle: {
            id: 'veh_detail',
            vin: 'DETAILVIN00001',
            plate: 'ABC123',
            make: 'Nissan',
            model: 'Patrol',
            year: 2024,
            source: 'MANUAL',
          },
          vehicleSource: 'MANUAL',
          manualVehicle: true,
          vehicleDataUnavailableReason: 'VIN unavailable on service invoice.',
          allowedActions: ['RESOLVE'],
          caseSummary: {
            id: 'case_cmp_1',
            type: 'CUSTOMER_COMPLAINT',
            status: 'SUBMITTED',
            lifecycleStatus: 'DRAFT',
            confidentialityLevel: 'NORMAL',
            branchId: 'branch_main',
            branchName: 'Main Branch',
            ownerId: 'usr_owner',
            ownerName: 'Owner User',
          },
          statusHistory: [
            { id: 'h1', fromStatus: null, toStatus: 'SUBMITTED', action: 'SUBMIT', actorId: 'usr_staff', actorRole: 'CR_OFFICER', requestSource: 'STAFF', reason: null, correlationId: null, createdAt: '2026-06-18T00:00:00.000Z' },
            { id: 'h2', fromStatus: 'SUBMITTED', toStatus: 'IN_PROGRESS', action: 'ASSIGN_INVESTIGATION', actorId: 'usr_mgr', actorRole: 'BRANCH_MANAGER', requestSource: 'STAFF', reason: null, correlationId: null, createdAt: '2026-06-19T00:00:00.000Z' },
          ],
        },
      });
    }
    if (String(input).endsWith('/complaints/cmp%2Fdetail/timeline')) {
      return jsonResponse({ items: [{ id: 'audit_att_1', type: 'ATTACHMENT', createdAt: '2026-06-19T11:00:00.000Z', actor: { id: 'usr_staff', name: 'Agent', role: null }, visibility: 'PUBLIC', customerVisible: true, summary: 'Attachment uploaded: invoice.pdf', related: { type: 'attachment', id: 'att_1', label: 'invoice.pdf' } }] });
    }
    if (String(input).endsWith('/complaints/cmp%2Fdetail/duplicate-candidates')) {
      return jsonResponse({
        items: [{
          id: 'cmp_duplicate',
          referenceNumber: 'CMP-DUP-001',
          status: 'SUBMITTED',
          severity: 'HIGH',
          subject: 'Engine noise repeat',
          branchId: 'branch_main',
          branchName: 'Main Branch',
          customerName: 'Faisal Al-Otaibi',
          ownerName: 'Hidden Staff',
          customerPhone: '+966500000001',
          vehicleVin: 'SEEDDEMO00001',
          createdAt: '2026-06-17T00:00:00.000Z',
          updatedAt: '2026-06-18T00:00:00.000Z',
        }],
        windowDays: 30,
      });
    }
    if (String(input).endsWith('/complaints/cmp%2Fdetail/related')) {
      return jsonResponse({
        items: [{
          id: 'cmp_related',
          referenceNumber: 'CMP-REL-001',
          status: 'IN_PROGRESS',
          severity: 'MEDIUM',
          subject: 'Linked service concern',
          branchId: 'branch_main',
          branchName: 'Main Branch',
          customerName: 'Related Customer',
          createdAt: '2026-06-16T00:00:00.000Z',
          updatedAt: '2026-06-19T00:00:00.000Z',
        }],
      });
    }
    if (String(input).endsWith('/cases/case_cmp_1/timeline')) {
      return jsonResponse({
        events: [
          { type: 'CASE_CREATED', occurredAt: '2026-06-18T00:00:00.000Z' },
          { type: 'COMPLAINT_STATUS', toStatus: 'SUBMITTED', action: 'SUBMIT', occurredAt: '2026-06-18T00:00:00.000Z' },
        ],
      });
    }
    if (String(input).endsWith('/cases/case_cmp_1/capa')) {
      return jsonResponse({
        items: [{
          id: 'capa_1',
          caseId: 'case_cmp_1',
          rootCause: 'Parts delay',
          correctiveAction: 'Call before 10 AM',
          preventiveAction: 'Daily parts review',
          ownerId: 'usr_owner',
          ownerName: 'Owner User',
          dueAt: '2026-06-25T09:00:00.000Z',
          status: 'OPEN',
          createdAt: '2026-06-20T08:00:00.000Z',
          updatedAt: '2026-06-20T08:00:00.000Z',
        }],
      });
    }
    if (String(input).startsWith('http://localhost:3000/audit/logs?')) {
      return jsonResponse({
        items: [{ id: 'aud_cmp_1', eventType: 'COMPLAINT', action: 'complaint_created', actorId: 'usr_staff', actorName: 'Case Owner', actorNameAr: 'مسؤول الشكوى', branchId: 'branch_main', branchName: 'Main Branch', branchNameAr: 'الفرع الرئيسي', displayTimeZone: 'Asia/Riyadh', targetType: 'complaint', targetId: 'cmp/detail', correlationId: 'corr_1', metadata: {}, createdAt: '2026-06-18T00:00:00.000Z' }],
        page: 1,
        pageSize: 25,
      });
    }
    if (String(input).endsWith('/complaints/cmp%2Fdetail/comments')) {
      return jsonResponse({
        items: [
          { id: 'cmt_internal', complaintId: 'cmp/detail', authorId: 'usr_commenter', body: 'Back office investigation note.', visibility: 'INTERNAL', createdAt: '2026-06-19T10:05:00.000Z' },
          { id: 'cmt_public', complaintId: 'cmp/detail', authorId: 'usr_commenter', body: 'Visible customer update.', visibility: 'PUBLIC', createdAt: '2026-06-19T10:10:00.000Z' },
        ],
      });
    }
    if (String(input).endsWith('/complaints/cmp%2Fdetail/surveys')) {
      return jsonResponse({
        items: [
          { id: 'survey_1', complaintId: 'cmp/detail', rating: 5, comment: 'Resolved well', submittedAt: '2026-06-20T10:00:00.000Z' },
        ],
      });
    }
    if (String(input).endsWith('/staff/assignable')) {
      return jsonResponse({
        staff: [{
          userId: 'usr_owner',
          displayName: 'Owner User',
          displayNameAr: 'موظف مسؤول',
          role: 'CR Manager',
          roleAr: 'مدير علاقات العملاء',
          branchLabel: 'Main Branch',
          branchLabelAr: 'الفرع الرئيسي',
        }],
      });
    }
    return jsonResponse({ error: { code: 'RBAC_FORBIDDEN' } }, 403);
  };
  const html = (await Promise.all(['work', 'communication', 'details'].map((tab) => ComplaintDetailPage({
    cookieHeader: 'cms_staff_session=raw-session',
    fetchImpl,
    params: Promise.resolve({ id: 'cmp/detail' }),
    searchParams: Promise.resolve({ locale: 'en', tab }),
  })))).map(renderToStaticMarkup).join('');

  const detailCall = calls.find((call) => String(call.input).endsWith('/complaints/cmp%2Fdetail'));
  const commentsCall = calls.find((call) => String(call.input).endsWith('/complaints/cmp%2Fdetail/comments'));
  const timelineCall = calls.find((call) => String(call.input).endsWith('/complaints/cmp%2Fdetail/timeline'));
  const surveyCall = calls.find((call) => String(call.input).endsWith('/complaints/cmp%2Fdetail/surveys'));
  const duplicateCall = calls.find((call) => String(call.input).endsWith('/complaints/cmp%2Fdetail/duplicate-candidates'));
  const relatedCall = calls.find((call) => String(call.input).endsWith('/complaints/cmp%2Fdetail/related'));
  const caseCall = calls.find((call) => String(call.input).endsWith('/cases/case_cmp_1/timeline'));
  const capaCall = calls.find((call) => String(call.input).endsWith('/cases/case_cmp_1/capa'));
  const staffCall = calls.find((call) => String(call.input).endsWith('/staff/assignable'));
  const auditCall = calls.find((call) => String(call.input).startsWith('http://localhost:3000/audit/logs?'));
  assert.ok(detailCall);
  assert.ok(commentsCall);
  assert.ok(timelineCall);
  assert.ok(surveyCall);
  assert.ok(duplicateCall);
  assert.ok(relatedCall);
  assert.ok(caseCall);
  assert.ok(capaCall);
  assert.ok(staffCall);
  assert.ok(auditCall);
  assert.equal(String(detailCall.input), 'http://localhost:3000/complaints/cmp%2Fdetail');
  assert.equal(String(commentsCall.input), 'http://localhost:3000/complaints/cmp%2Fdetail/comments');
  assert.equal(String(timelineCall.input), 'http://localhost:3000/complaints/cmp%2Fdetail/timeline');
  assert.equal(String(surveyCall.input), 'http://localhost:3000/complaints/cmp%2Fdetail/surveys');
  assert.equal(String(duplicateCall.input), 'http://localhost:3000/complaints/cmp%2Fdetail/duplicate-candidates');
  assert.equal(String(relatedCall.input), 'http://localhost:3000/complaints/cmp%2Fdetail/related');
  assert.equal(String(caseCall.input), 'http://localhost:3000/cases/case_cmp_1/timeline');
  assert.equal(String(capaCall.input), 'http://localhost:3000/cases/case_cmp_1/capa');
  assert.equal(String(staffCall.input), 'http://localhost:3000/staff/assignable');
  assert.equal(String(auditCall.input), 'http://localhost:3000/audit/logs?page=1&pageSize=25&targetId=cmp%2Fdetail&targetType=complaint');
  assert.doesNotMatch(String(detailCall.input), /role|actor|workflow|branchId/i);
  assert.doesNotMatch(String(commentsCall.input), /role|actor|workflow|branchId|token|credential/i);
  assert.doesNotMatch(String(timelineCall.input), /role|actor|workflow|branchId|token|credential/i);
  assert.doesNotMatch(String(surveyCall.input), /role|actor|workflow|branchId|token|credential/i);
  assert.doesNotMatch(String(duplicateCall.input), /role|actor|workflow|branchId|token|credential/i);
  assert.doesNotMatch(String(relatedCall.input), /role|actor|workflow|branchId|token|credential/i);
  assert.doesNotMatch(String(caseCall.input), /role|actor|workflow|branchId/i);
  assert.doesNotMatch(String(capaCall.input), /role|actor|workflow|branchId/i);
  assert.doesNotMatch(String(staffCall.input), /role|actor|workflow|branchId|owner|token|credential/i);
  assert.deepEqual(detailCall.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session',
  });
  assert.deepEqual(commentsCall.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session',
  });
  assert.deepEqual(timelineCall.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session',
  });
  assert.deepEqual(surveyCall.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session',
  });
  assert.deepEqual(duplicateCall.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session',
  });
  assert.deepEqual(relatedCall.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session',
  });
  assert.deepEqual(staffCall.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session',
  });
  assert.match(html, /CMP-DETAIL-001/);
  assert.match(html, /Attachment uploaded: invoice\.pdf/);
  assert.match(html, /<details class="shrink-0 overflow-hidden rounded-2xl border border-line-subtle bg-surface shadow-sm group">/);
  assert.match(html, /Audit log/);
  assert.match(html, /complaint created/);
  assert.match(html, /Related complaints/);
  assert.match(html, /Likely duplicates/);
  assert.match(html, /Linked complaints/);
  assert.match(html, /CMP-DUP-001/);
  assert.match(html, /CMP-REL-001/);
  assert.match(html, /Link as related/);
  assert.match(html, /Unlink/);
  assert.match(html, /Related Customer/);
  assert.match(html, /In [Pp]rogress/);
  assert.match(html, /High/);
  assert.match(html, /Engine noise/);
  assert.match(html, /Faisal Al-Otaibi/);
  assert.match(html, /\+966500000002/);
  assert.match(html, /CUST-DETAIL-001/);
  assert.match(html, /Nissan Patrol 2024/);
  assert.match(html, /DETAILVIN00001/);
  assert.match(html, /ABC123/);
  assert.match(html, /Resolve/);
  assert.doesNotMatch(html, />Close</);
  assert.match(html, /Main Branch/);
  assert.doesNotMatch(html, />branch_main</);
  assert.match(html, /Case timeline/);
  assert.match(html, /Case status/);
  assert.match(html, /Customer complaint/);
  assert.match(html, /Main Branch/);
  assert.match(html, /Owner User/);
  assert.match(html, /CAPA owner/);
  assert.match(html, /Owner User - CR Manager - Main Branch/);
  assert.match(html, /Parts delay/);
  assert.match(html, /Open/);
  assert.match(html, /Back office investigation note\./);
  assert.match(html, /Visible customer update\./);
  assert.match(html, /5 \/ 5/);
  assert.match(html, /Jun 20, 2026/);
  assert.ok(html.includes(complaintTabsText.en.dms));
  assert.match(html, /Customer source/);
  assert.match(html, /DMS match/);
  assert.match(html, /Manual entry/);
  assert.match(html, /VIN unavailable on service invoice\./);
  assert.match(html, /Why are you changing this\?/);
  assert.match(html, /Submitted/);
  assert.match(html, /In [Pp]rogress/);
  assert.doesNotMatch(html, /usr_mgr|usr_staff|Hidden Staff|\+966500000001|SEEDDEMO00001/);
});

test('complaint detail route renders error when backend denies detail read', async () => {
  const fetchImpl: typeof fetch = async () => jsonResponse({ error: { code: 'BRANCH_SCOPE_FORBIDDEN' } }, 403);
  const html = renderToStaticMarkup(
    await ComplaintDetailPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      params: Promise.resolve({ id: 'cmp_denied' }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(html, /You do not have permission to view this case\./);
  assert.match(html, /role="alert"/);
  assert.doesNotMatch(html, /Complaint facts/);
  assert.doesNotMatch(html, /CMP-2026-001/);
  assert.doesNotMatch(html, /CMP-DETAIL-001/);
});

test('complaint detail relation panel renders empty denied and Arabic states safely', async () => {
  const empty = renderToStaticMarkup(
    await ComplaintDetailPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.endsWith('/complaints/cmp_empty')) return jsonResponse({ complaint: complaintDetailFixture({ id: 'cmp_empty' }) });
        if (url.includes('/duplicate-candidates')) return jsonResponse({ items: [], windowDays: 30 });
        return jsonResponse({ items: [] });
      },
      params: Promise.resolve({ id: 'cmp_empty' }),
      searchParams: Promise.resolve({ locale: 'en', tab: 'details' }),
    }),
  );
  const denied = renderToStaticMarkup(
    await ComplaintDetailPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async (input) => String(input).endsWith('/complaints/cmp_denied')
        ? jsonResponse({ complaint: complaintDetailFixture({ id: 'cmp_denied' }) })
        : jsonResponse({ error: { code: 'RBAC_FORBIDDEN' } }, 403),
      params: Promise.resolve({ id: 'cmp_denied' }),
      searchParams: Promise.resolve({ locale: 'en', tab: 'details' }),
    }),
  );
  const arabic = renderToStaticMarkup(
    await ComplaintDetailPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.endsWith('/complaints/cmp_ar')) return jsonResponse({ complaint: complaintDetailFixture({ id: 'cmp_ar' }) });
        if (url.includes('/duplicate-candidates')) return jsonResponse({ items: [], windowDays: 30 });
        return jsonResponse({ items: [] });
      },
      params: Promise.resolve({ id: 'cmp_ar' }),
      searchParams: Promise.resolve({ locale: 'ar', tab: 'details' }),
    }),
  );

  assert.match(empty, /No likely duplicates or linked complaints are visible\./);
  assert.match(empty, /role="status"/);
  assert.match(denied, /Related complaint checks are not available for your current scope\./);
  assert.match(denied, /role="alert"/);
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(complaintRelationsText.ar.title));
  assert.ok(arabic.includes(complaintRelationsText.ar.states.empty));
});

test('complaint detail workspace keeps responsive detail layout classes', async () => {
  const detail = complaintDetailViewFixture() as never;
  const html = ['work', 'details'].map((initialTab) => renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { detail, initialTab: initialTab as never, locale: 'en' }))).join('');

  assert.match(html, /hidden w-80 shrink-0/);
  assert.match(html, /2xl:grid-cols-2/);
  assert.match(html, /grid-cols-\[minmax\(4\.5rem,0\.7fr\)_minmax\(7rem,1\.3fr\)\]/);
});

test('investigation findings show the writing officer in English and Arabic', () => {
  const detail = complaintDetailViewFixture({ investigationNotes: 'Checked wiring', investigationAuthor: { name: 'Backup Officer', nameAr: 'الموظف البديل' } }) as never;
  const english = renderToStaticMarkup(React.createElement(ComplaintWorkspace, { detail, locale: 'en', state: 'ready' }));
  const arabic = renderToStaticMarkup(React.createElement(ComplaintWorkspace, { detail, locale: 'ar', state: 'ready' }));
  assert.match(english, /Investigation Findings &amp; Notes.*Backup Officer/);
  assert.match(arabic, /نتائج وملاحظات التحقيق.*الموظف البديل/);
});

test('complaint detail workspace source is privacy-safe and render-only', () => {
  const source = readFileSync('apps/web/src/components/complaint-detail-workspace/index.tsx', 'utf8');
  const correctionSource = readFileSync('apps/web/src/components/complaint-detail-workspace/provenance-correction-panel.tsx', 'utf8');
  const wrapper = readFileSync('apps/web/src/app/complaint-detail-workspace.tsx', 'utf8');
  const textSource = readFileSync('apps/web/src/i18n/staff-complaint-detail.ts', 'utf8');
  const combined = `${source}\n${textSource}`;

  assert.doesNotMatch(combined, /fetch\(|localStorage|sessionStorage|document\.cookie|https?:\/\//);
  assert.doesNotMatch(combined, /[\w.-]+@[\w.-]+/);
  assert.doesNotMatch(combined, /\b\+?\d{10,}\b/);
  assert.doesNotMatch(combined, /staff PII|provider|storage URL|portalData|originalValues/i);
  assert.doesNotMatch(correctionSource, /branchId|roleCode|actorId|ownerId|workflow|password|otp|token|credential|localStorage|sessionStorage/i);
  assert.match(correctionSource, /expectedUpdatedAt/);
  assert.match(wrapper, /components\/complaint-detail-workspace/);
});

test('complaint detail comments render visibility badges composer and comment rows', async () => {
  const html = renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { detail: complaintDetailViewFixture() as never, initialTab: 'communication', locale: 'en' }));

  assert.match(html, /Internal only/);
  assert.match(html, /Customer visible/);
  assert.match(html, /No comments or public updates yet\./);
  assert.doesNotMatch(html, /Investigation note for the case team\./);
  assert.doesNotMatch(html, /Your complaint is under review by the customer relations team\./);
  assert.match(html, /Add complaint comment/);
  assert.ok(html.includes(collaborationText.en.additions));
  assert.doesNotMatch(html, /Requires action/);
  assert.match(html, /Visibility/);
});

test('complaint detail comments preview states render loading empty and error messages', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ comments: 'loading' }) }));
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ comments: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ comments: 'error' }) }));

  assert.match(loading, /Loading comments\./);
  assert.match(empty, /No comments or public updates yet\./);
  assert.match(error, /Comments could not be loaded\. Refresh and try again\./);
  assert.match(error, /role="alert"/);
});

test('complaint detail comments source has no direct private data access', () => {
  const source = readFileSync('apps/web/src/components/complaint-comments-panel/index.tsx', 'utf8');

  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie|https?:\/\//);
  assert.doesNotMatch(source, /[\w.-]+@[\w.-]+|\b\+?\d{10,}\b/);
  assert.doesNotMatch(source, /DMS|audit|portal|staff PII|provider|storage URL|uploadUrl|downloadUrl|token|credentials/i);
});

test('complaint detail attachment controls render actions and scan states', async () => {
  const pending = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'pending' }) }));
  const clean = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'clean' }) }));
  const rejected = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'rejected' }) }));

  assert.match(pending, /Upload file/);
  assert.match(pending, /Download when authorized/);
  assert.match(pending, /Scan pending/);
  assert.match(pending, /Backend authorizes every upload and download/);
  assert.match(clean, /Scan clean/);
  assert.match(rejected, /Scan rejected/);
});

test('attachment rejection requires confirmation UI', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', attachment: 'rejected' }) }));

  assert.ok(html.includes(confirmationText.en.attachmentReject.title));
  assert.ok(html.includes(confirmationText.en.attachmentReject.body));
  assert.ok(html.includes(confirmationText.en.attachmentReject.confirm));
  assert.match(html, /role="alert"/);
});

test('complaint detail attachment preview states render loading empty and error messages', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'loading' }) }));
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'error' }) }));

  assert.match(loading, /Loading attachments\./);
  assert.match(empty, /No attachments yet\./);
  assert.match(error, /Attachments could not be loaded\. Refresh and try again\./);
  assert.match(error, /role="alert"/);
});

test('complaint detail attachment download failure keeps row and button visible', () => {
  const html = renderToStaticMarkup(React.createElement(ComplaintAttachmentControls, {
    attachmentState: 'download-error',
    complaintId: 'cmp_1',
    locale: 'en',
  }));
  const arabic = renderToStaticMarkup(React.createElement(ComplaintAttachmentControls, {
    attachmentState: 'download-error',
    complaintId: 'cmp_1',
    locale: 'ar',
  }));

  assert.match(html, /supporting-document\.pdf/);
  assert.match(html, /Download when authorized/);
  assert.match(html, /Download is unavailable in this environment\./);
  assert.doesNotMatch(html, /Attachments could not be loaded/);
  assert.ok(arabic.includes(complaintDetailText.ar.attachmentUploadMessages.downloadUnavailable));
  assert.doesNotMatch(arabic, /Download is unavailable in this environment/);
});

test('Arabic complaint detail attachment controls keep RTL localized labels', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', attachment: 'clean' }) }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(complaintDetailText.ar.sections.attachments));
  assert.ok(html.includes(complaintDetailText.ar.attachmentActions.upload));
  assert.ok(html.includes(complaintDetailText.ar.badges.clean));
});

test('complaint detail attachment controls do not transfer or expose files', () => {
  const source = readFileSync('apps/web/src/components/complaint-attachment-controls/index.tsx', 'utf8');

  assert.doesNotMatch(source, /fetch\(|FileReader|createObjectURL|localStorage|sessionStorage|document\.cookie|https?:\/\//);
  assert.doesNotMatch(source, /uploadUrl|downloadUrl|storageUrl|token|credentials/i);
});

test('complaint detail workflow modal renders actions and required comment validation', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', workflow: 'validation' }) }));

  for (const action of complaintDetailText.en.workflow.actions) {
    assert.ok(html.includes(action));
  }
  assert.match(html, /Workflow action/);
  assert.match(html, /Add the required comment or reason\./);
  assert.match(html, /aria-label="Workflow action"/);
  assert.match(html, /role="alert"/);
});

test('complaint workflow modal renders minimal fields for required actions', () => {
  const options = { branches: [{ id: 'branch_service', code: 'SERVICE', nameEn: 'Service Branch', nameAr: 'فرع الصيانة' }], categories: [], departments: [{ id: 'dept_service', code: 'SERVICE', nameEn: 'Service', nameAr: 'الصيانة' }], severities: [] };
  const staff = [{ userId: 'usr_owner', displayName: 'Owner User', displayNameAr: 'مسؤول', role: 'CR Manager', roleAr: 'مدير', branchLabel: 'Service Branch', branchLabelAr: 'فرع الصيانة' }];
  const assignmentOptions = {
    users: [{ id: 'usr_owner', nameEn: 'Owner User', nameAr: 'Owner User', branchId: 'branch_service', departmentId: 'dept_service', roleCode: 'CR_MANAGER' }],
    departments: [{ id: 'dept_service', nameEn: 'Service', nameAr: 'Service', branchId: 'branch_service' }],
  };
  const render = (action: import('../../src/lib/staff-complaints-api').ComplaintTransitionAction, extra: { vehicleNeedsUnavailableReason?: boolean } = {}) => renderToStaticMarkup(React.createElement(ComplaintWorkflowModal, { allowedActions: [action], assignmentOptions, complaintId: 'cmp_1', locale: 'en', options, staff, status: 'SUBMITTED', ...extra }));

  assert.match(render('ACCEPT_INTAKE'), /Nothing else is needed/);
  assert.match(render('APPROVE_AND_ROUTE'), /Target branch/);
  assert.match(render('APPROVE_AND_ROUTE'), /Assigned department/);
  assert.match(render('APPROVE_AND_ROUTE'), /Assigned user/);
  assert.match(render('ASSIGN_INVESTIGATION'), /Assigned user/);
  assert.match(render('RESOLVE'), /Resolution type/);
  assert.match(render('RESOLVE'), /Resolution summary/);
  assert.match(render('CLOSE', { vehicleNeedsUnavailableReason: true }), /Customer communication status/);
  assert.match(render('CLOSE', { vehicleNeedsUnavailableReason: true }), /Vehicle data unavailable reason/);
});

test('complaint detail workflow only shows destructive confirmation for close and reject UI', async () => {
  const options = { branches: [{ id: 'branch_service', code: 'SERVICE', nameEn: 'Service Branch', nameAr: 'ÙØ±Ø¹ Ø§Ù„ØµÙŠØ§Ù†Ø©' }], categories: [], departments: [{ id: 'dept_service', code: 'SERVICE', nameEn: 'Service', nameAr: 'Ø§Ù„ØµÙŠØ§Ù†Ø©' }], severities: [] };
  const staff = [{ userId: 'usr_owner', displayName: 'Owner User', displayNameAr: 'Ù…Ø³Ø¤ÙˆÙ„', role: 'CR Manager', roleAr: 'Ù…Ø¯ÙŠØ±', branchLabel: 'Service Branch', branchLabelAr: 'ÙØ±Ø¹ Ø§Ù„ØµÙŠØ§Ù†Ø©' }];
  const destructive = renderToStaticMarkup(React.createElement(ComplaintWorkflowModal, { allowedActions: ['CLOSE'], complaintId: 'cmp_1', locale: 'en', options, staff, workflowState: 'validation', status: 'RESOLVED' }));
  const reject = renderToStaticMarkup(React.createElement(ComplaintWorkflowModal, { allowedActions: ['REJECT_AS_INVALID'], complaintId: 'cmp_1', locale: 'en', options, staff, workflowState: 'validation', status: 'SUBMITTED' }));
  const assignment = renderToStaticMarkup(React.createElement(ComplaintWorkflowModal, { allowedActions: ['ASSIGN_INVESTIGATION'], complaintId: 'cmp_1', locale: 'en', options, staff, workflowState: 'validation', status: 'BRANCH_REVIEW' }));

  assert.ok(destructive.includes(confirmationText.en.workflowCloseReject.title));
  assert.ok(destructive.includes(confirmationText.en.workflowCloseReject.body));
  assert.ok(destructive.includes(complaintDetailText.en.workflow.actions[5]));
  assert.ok(reject.includes(confirmationText.en.workflowCloseReject.title));
  assert.ok(reject.includes(complaintDetailText.en.workflow.actions[6]));
  assert.doesNotMatch(assignment, new RegExp(confirmationText.en.workflowCloseReject.title));
  assert.match(destructive, /role="alert"/);
});

test('complaint detail workflow preview states render safely', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ workflow: 'loading' }) }));
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ workflow: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ workflow: 'error' }) }));
  const success = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ workflow: 'success' }) }));
  const conflict = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ workflow: 'conflict' }) }));

  assert.match(loading, /Submitting workflow action\./);
  assert.match(empty, /No workflow actions are available\./);
  assert.match(error, /Action was not saved\. Check the fields and try again\./);
  assert.match(success, /Action saved\. The case will reload with the latest status\./);
  assert.match(conflict, /Someone else changed this case\. Reload latest detail before retrying\./);
  assert.match(conflict, /Reload latest detail/);
  assert.match(conflict, /Retry after reload/);
});

test('Arabic complaint detail workflow modal keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', workflow: 'validation' }) }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(complaintDetailText.ar.sections.workflow));
  assert.ok(html.includes(complaintDetailText.ar.workflow.actions[0]));
  assert.ok(html.includes(complaintDetailText.ar.workflow.validation));
});

test('complaint detail workflow source does not decide transitions', () => {
  const source = readFileSync('apps/web/src/components/complaint-workflow-modal/index.tsx', 'utf8');

  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie/);
  assert.doesNotMatch(source, /applyTransition|toStatus|nextStatus|currentState|branchScope|roleCode/);
  assert.doesNotMatch(source, /PATCH|DELETE|POST|createObjectURL|Blob/);
  assert.match(source, /submitStaffComplaintWorkflowAction/);
});

test('English and Arabic render complete detail workspace regions together', async () => {
  const english = (await Promise.all([
    StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', workflow: 'conflict' }) }),
    StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', comments: 'empty' }) }),
    StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', attachment: 'clean' }) }),
  ])).map(renderToStaticMarkup).join('');
  const arabic = (await Promise.all([
    StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', workflow: 'conflict' }) }),
    StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', comments: 'empty' }) }),
    StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', attachment: 'clean' }) }),
  ])).map(renderToStaticMarkup).join('');

  assert.match(english, /dir="ltr"/);
  assert.ok(english.includes(complaintDetailText.en.sections.facts));
  assert.ok(english.includes(complaintDetailText.en.sections.internalComments));
  assert.ok(english.includes(complaintDetailText.en.sections.attachments));
  assert.ok(english.includes(complaintDetailText.en.sections.workflow));
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(complaintDetailText.ar.sections.facts));
  assert.ok(arabic.includes(complaintDetailText.ar.sections.internalComments));
  assert.ok(arabic.includes(complaintDetailText.ar.sections.attachments));
  assert.ok(arabic.includes(complaintDetailText.ar.sections.workflow));
});

test('complaint detail conflict recovery remains UI-only', () => {
  const source = readFileSync('apps/web/src/components/complaint-workflow-modal/index.tsx', 'utf8');

  assert.match(source, /reload/);
  assert.match(source, /retry/);
  assert.doesNotMatch(source, /fetch\(|location\.reload|router\.refresh|window\.location|setInterval|localStorage|sessionStorage/);
});

test('admin branches departments screen renders only for admin preview', async () => {
  const admin = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', session: 'signed-in' }) }));
  const staff = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }) }));

  assert.match(admin, /Branches and departments/);
  assert.match(admin, /Branches/);
  assert.match(admin, /Departments/);
  assert.match(admin, /Create/);
  assert.match(admin, /Edit/);
  assert.match(admin, /Deactivate/);
  assert.ok(admin.includes(confirmationText.en.deactivate.title));
  assert.ok(admin.includes(confirmationText.en.deactivate.confirm));
  assert.match(admin, /Active/);
  assert.match(admin, /Inactive/);
  assert.doesNotMatch(staff, /Branches and departments/);
});

test('admin branches departments preview states render safely', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'loading' }) }));
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'error' }) }));
  const success = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'success' }) }));
  const validation = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'validation' }) }));
  const conflict = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'conflict' }) }));

  assert.match(loading, /Loading branches and departments\./);
  assert.match(empty, /No branches or departments are configured yet\./);
  assert.match(error, /Admin configuration could not be loaded\. Try again\./);
  assert.match(success, /Configuration change saved\./);
  assert.match(validation, /Review the highlighted fields\./);
  assert.match(conflict, /Record changed by someone else\. Reload before retrying\./);
});

test('Arabic admin branches departments keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', role: 'admin' }) }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(adminBranchesText.ar.title));
  assert.ok(html.includes(adminBranchesText.ar.sections.branches));
  assert.ok(html.includes(adminBranchesText.ar.actions.create));
});

// The admin page wraps the session-dependent hub in Suspense; resolve that boundary the way the server does.
async function renderAdminPage(props: Parameters<typeof AdminPage>[0]): Promise<string> {
  const page = await AdminPage(props);
  const content = page.props.children as React.ReactElement<Parameters<typeof AdminHubContent>[0]>;
  return renderToStaticMarkup(await AdminHubContent(content.props));
}

test('admin overview route renders localized workspace hub without preview controls', async () => {
  const session = { cookieHeader: 'cms_staff_session=hub-test', fetchImpl: adminHubSessionFetch };
  const english = await renderAdminPage({ ...session, searchParams: Promise.resolve({ locale: 'en' }) });
  const arabic = await renderAdminPage({ ...session, searchParams: Promise.resolve({ locale: 'ar' }) });

  assert.match(english, /dir="ltr"/);
  assert.match(english, /Administration/);
  assert.match(english, /Users/);
  assert.match(english, /Roles and permissions/);
  assert.match(english, /Branches and departments/);
  assert.match(english, /Categories and SLA/);
  assert.match(english, /Notification templates/);
  assert.match(english, /href="\/admin\/users\?locale=en"/);
  assert.match(english, /href="\/admin\/roles\?locale=en"/);
  assert.match(english, /href="\/admin\/branches\?locale=en"/);
  assert.doesNotMatch(english, /Audit viewer/);
  assert.doesNotMatch(english, /Admin settings could not be loaded/);
  assert.doesNotMatch(english, /Complaint intake dropdowns/);
  assert.match(arabic, /dir="rtl"/);
  assert.match(arabic, /href="\/admin\/users\?locale=ar"/);
});

test('admin overview route is a hub and does not fetch workspace data', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).endsWith('/auth/me')) return adminHubSessionFetch(input, init);
    if (String(input).endsWith('/admin/users')) {
      return jsonResponse({
        users: [],
        roles: [{ id: 'role_admin', code: 'ADMIN', nameEn: 'System Admin', nameAr: 'مدير النظام' }],
        branches: [{ id: 'branch_main', code: 'MAIN', nameEn: 'Main Branch', nameAr: 'الفرع الرئيسي' }],
      });
    }
    if (String(input).endsWith('/complaints/form-options')) {
      return jsonResponse({
        branches: [{ id: 'branch_main', code: 'MAIN', nameEn: 'Main Branch', nameAr: 'الفرع الرئيسي' }],
        categories: [
          { id: 'cat_vehicle', code: 'VEHICLE', nameEn: 'Vehicle issue', nameAr: 'مشكلة مركبة', departmentId: null, branchId: null },
          { id: 'cat_engine', code: 'ENGINE', nameEn: 'Engine noise', nameAr: 'صوت المحرك', departmentId: 'dep_vehicle', branchId: null },
        ],
        severities: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
      });
    }
    return jsonResponse({});
  };

  const html = await renderAdminPage({
    cookieHeader: 'cms_staff_session=raw-session',
    fetchImpl,
    searchParams: Promise.resolve({ locale: 'en' }),
  });

  assert.equal(calls.length, 1);
  assert.ok(String(calls[0]!.input).endsWith('/auth/me'));
  assert.match(html, /Internal ticket configuration/);
  assert.match(html, /Open workspace/);
  assert.doesNotMatch(html, /Main Branch|Vehicle issue|Engine noise/);
  assert.doesNotMatch(html, /disabled=""/);
});

test('admin overview route does not render disabled preview action buttons', async () => {
  const html = await renderAdminPage({ searchParams: Promise.resolve({ locale: 'en', admin: 'conflict' }) });

  assert.match(html, /Administration/);
  assert.doesNotMatch(html, /href=/);
  assert.doesNotMatch(html, /Confirm deactivate/);
  assert.doesNotMatch(html, /disabled=""/);
});

const adminHubSessionFetch: typeof fetch = async () => jsonResponse({ user: {
  sessionId: 'hub-session', userId: 'hub-admin', email: null, nameEn: 'Admin', nameAr: 'الإدارة',
  roleCode: 'ADMIN', permissions: [], branchId: null,
} });

test('admin branches route renders real master data labels', async () => {
  const fetchImpl: typeof fetch = async () => jsonResponse({
    branches: [{ id: 'branch_main', code: 'MAIN', nameEn: 'Main Branch', nameAr: 'Ø§Ù„ÙØ±Ø¹ Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠ' }],
    categories: [{ id: 'cat_vehicle', code: 'VEHICLE', nameEn: 'Vehicle issue', nameAr: 'مشكلة مركبة', departmentId: null, branchId: null }],
    departments: [{ id: 'dept_new', code: 'NEW_TEAM', nameEn: 'New Team', nameAr: 'الفريق الجديد', branchId: null }],
    severities: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
  });
  const english = renderToStaticMarkup(await AdminBranchesPage({ cookieHeader: 'cms_staff_session=raw-session', fetchImpl, searchParams: Promise.resolve({ locale: 'en' }) }));
  const arabic = renderToStaticMarkup(await AdminBranchesPage({ cookieHeader: 'cms_staff_session=raw-session', fetchImpl, searchParams: Promise.resolve({ locale: 'ar' }) }));

  assert.match(english, /dir="ltr"/);
  assert.match(english, /Complaint intake dropdowns/);
  assert.match(english, /Main Branch/);
  assert.match(english, /New Team/);
  assert.match(english, /Departments/);
  assert.match(english, /Vehicle issue/);
  assert.doesNotMatch(english, /Branches and departments/);
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(adminUsersText.ar.masterData.title));
  assert.match(arabic, /الفريق الجديد/);
  assert.match(arabic, /الأقسام/);
});

test('admin branches route fails closed when master data is unavailable', async () => {
  const html = renderToStaticMarkup(
    await AdminBranchesPage({ cookieHeader: 'cms_staff_session=raw-session', fetchImpl: async () => new Response('', { status: 403 }), searchParams: Promise.resolve({ locale: 'en' }) }),
  );

  assert.match(html, /Complaint intake dropdowns/);
  assert.match(html, /Intake dropdown values could not be loaded\./);
  assert.match(html, /role="alert"/);
});

test('admin branches departments source is render-only and privacy-safe', () => {
  const source = readFileSync('apps/web/src/components/admin-branches-departments/index.tsx', 'utf8');
  const wrapper = readFileSync('apps/web/src/app/admin-branches-departments.tsx', 'utf8');
  const surfaces = readFileSync('apps/web/src/components/admin-surfaces/index.tsx', 'utf8');
  const surfacesWrapper = readFileSync('apps/web/src/app/admin-surfaces.tsx', 'utf8');

  assert.match(source, /xl:grid-cols-2/);
  assert.match(source, /min-w-\[34rem\]/);
  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie/);
  assert.doesNotMatch(source, /roleCode|principal|branchScope|audit|portal|DMS|@|\b\+?\d{10,}\b/i);
  assert.match(wrapper, /components\/admin-branches-departments/);
  assert.doesNotMatch(surfaces, /fetch\(|localStorage|sessionStorage|document\.cookie|mutation|PATCH|DELETE|POST/);
  assert.match(surfacesWrapper, /components\/admin-surfaces/);
});

test('admin users roles screen is hidden from staff and does not expose fake reset actions', async () => {
  const admin = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', session: 'signed-in' }) }));
  const staff = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }) }));

  assert.match(admin, /Users, roles, and branch scope/);
  assert.doesNotMatch(admin, /Staff user placeholder/);
  assert.doesNotMatch(admin, /Send reset/);
  assert.match(admin, /Accounts use the initial password until the user changes it through password reset\./);
  assert.doesNotMatch(admin, /reset token/i);
  assert.doesNotMatch(staff, /Users, roles, and branch scope/);
});

test('admin users roles preview states render safely', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'loading' }) }));
  const validation = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'validation' }) }));

  assert.match(loading, /Loading admin settings\./);
  assert.match(validation, /Review the required admin fields\./);
  assert.match(validation, /role="alert"/);
});

test('Arabic admin users roles keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', role: 'admin' }) }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(adminUsersText.ar.title));
  assert.ok(html.includes(adminUsersText.ar.resetMessage));
});

test('admin users route renders English and Arabic labels', async () => {
  const english = renderToStaticMarkup(await AdminUsersPage({ searchParams: Promise.resolve({ locale: 'en' }) }));
  const arabic = renderToStaticMarkup(await AdminUsersPage({ searchParams: Promise.resolve({ locale: 'ar' }) }));

  assert.match(english, /dir="ltr"/);
  assert.match(english, /Users, roles, and branch scope/);
  assert.match(english, /Admin settings could not be loaded\. Try again\./);
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(adminUsersText.ar.title));
  assert.ok(arabic.includes(adminUsersText.ar.states.error));
});

test('admin users route fails closed when backend data is unavailable', async () => {
  const html = renderToStaticMarkup(
    await AdminUsersPage({ searchParams: Promise.resolve({ locale: 'en', admin: 'validation' }) }),
  );

  assert.match(html, /Admin settings could not be loaded\. Try again\./);
  assert.match(html, /role="alert"/);
  assert.doesNotMatch(html, /Create user/);
  assert.doesNotMatch(html, /disabled=""/);
});

test('admin users roles renders real account actions when backend data is present', () => {
  const html = renderToStaticMarkup(
    React.createElement(AdminUsersRoles, {
      createAction: async () => undefined,
      data: {
        users: [
          {
            id: 'usr_1',
            email: 'advisor@cms-auto.test',
            nameEn: 'Service Advisor',
            nameAr: 'Service Advisor',
            roleCode: 'CR_OFFICER',
            roleName: 'CR Officer',
            branchId: 'branch_main',
            branchName: 'Main branch',
            departmentId: 'dept_service',
            departmentName: 'Service',
            isActive: true,
          },
        ],
        roles: [{ id: 'role_1', code: 'CR_OFFICER', nameEn: 'CR Officer', nameAr: 'CR Officer' }],
        branches: [{ id: 'branch_main', code: 'MAIN', nameEn: 'Main branch', nameAr: 'Main branch' }],
        departments: [{ id: 'dept_service', code: 'SERVICE', nameEn: 'Service', nameAr: 'الخدمة', branchId: null }],
      },
      locale: 'en',
      toggleAction: async () => undefined,
    }),
  );

  assert.match(html, /Create user/);
  assert.match(html, /Service Advisor/);
  assert.match(html, /advisor@cms-auto\.test/);
  assert.match(html, /Deactivate/);
  assert.doesNotMatch(html, /disabled=""/);
});

test('multi-recipient task assignment renders live users and departments in English and Arabic', () => {
  const options = {
    users: [{ id: 'user_sales', nameEn: 'Sales User', nameAr: 'موظف المبيعات', branchId: null, departmentId: 'dept_sales', roleCode: 'CR_OFFICER' }],
    departments: [{ id: 'dept_sales', nameEn: 'Sales', nameAr: 'المبيعات', branchId: null }],
  };
  const english = renderToStaticMarkup(React.createElement(AssignmentPicker, { departmentName: 'assignedDepartmentIds', locale: 'en', multiple: true, options, userName: 'assignedUserIds' }));
  const arabic = renderToStaticMarkup(React.createElement(AssignmentPicker, { departmentName: 'assignedDepartmentIds', locale: 'ar', multiple: true, options, userName: 'assignedUserIds' }));

  assert.match(english, /Sales User/);
  assert.match(english, /Sales/);
  assert.match(english, /name="assignedUserIds"/);
  assert.match(english, /name="assignedDepartmentIds"/);
  assert.match(arabic, /موظف المبيعات/);
  assert.match(arabic, /المبيعات/);
});

test('admin users roles source is render-only and reset-safe', () => {
  const source = readFileSync('apps/web/src/components/admin-users-roles/index.tsx', 'utf8');
  const wrapper = readFileSync('apps/web/src/app/admin-users-roles.tsx', 'utf8');

  assert.match(source, /min-w-\[50rem\]/);
  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie/);
  assert.doesNotMatch(source, /resetToken|token|otp|hash|principal|audit|portal|DMS|\b\+?\d{10,}\b/i);
  assert.match(wrapper, /components\/admin-users-roles/);
});

test('admin categories severity SLA screen renders only for admin preview', async () => {
  const admin = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', session: 'signed-in' }) }));
  const staff = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }) }));

  assert.match(admin, /Categories, severities, and SLA policies/);
  assert.match(admin, /Category tree/);
  assert.match(admin, /Severity values/);
  assert.match(admin, /SLA policies/);
  assert.match(admin, /No category or SLA settings are configured yet\./);
  assert.doesNotMatch(admin, /80% warning|2 hours|Submitted review/);
  assert.match(admin, /SLA deadlines are calculated and enforced by the backend\./);
  assert.doesNotMatch(staff, /Categories, severities, and SLA policies/);
});

test('admin categories severity SLA preview states render safely', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'loading' }) }));
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'error' }) }));
  const success = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'success' }) }));
  const validation = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'validation' }) }));
  const conflict = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'conflict' }) }));

  assert.match(loading, /Loading category and SLA settings\./);
  assert.match(empty, /No category or SLA settings are configured yet\./);
  assert.match(error, /Admin settings could not be loaded\. Try again\./);
  assert.match(success, /Admin setting saved\./);
  assert.match(validation, /Review category hierarchy, severity value, and SLA duration fields\./);
  assert.match(conflict, /Record changed by someone else\. Reload before retrying\./);
});

test('Arabic admin categories severity SLA keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', role: 'admin', admin: 'validation' }) }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(adminCategoriesSlaText.ar.title));
  assert.ok(html.includes(adminCategoriesSlaText.ar.sections.sla));
  assert.ok(html.includes(adminCategoriesSlaText.ar.states.validation));
});

test('admin categories route renders English and Arabic labels', async () => {
  const english = renderToStaticMarkup(await AdminCategoriesPage({ searchParams: Promise.resolve({ locale: 'en' }) }));
  const arabic = renderToStaticMarkup(await AdminCategoriesPage({ searchParams: Promise.resolve({ locale: 'ar' }) }));

  assert.match(english, /dir="ltr"/);
  assert.match(english, /Categories, severities, and SLA policies/);
  assert.match(english, /SLA policies/);
  assert.match(english, /SLA deadlines are calculated and enforced by the backend\./);
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(adminCategoriesSlaText.ar.title));
  assert.ok(arabic.includes(adminCategoriesSlaText.ar.sections.sla));
});

test('admin categories route renders real category and SLA policy rows through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    const url = String(input);
    if (url.endsWith('/admin/categories')) {
      return jsonResponse({
        items: [
          { id: 'cat_service', code: 'SERVICE', nameEn: 'Service Quality', nameAr: 'جودة الخدمة', departmentId: null, branchId: null, isActive: true },
          { id: 'cat_delay', code: 'DELAY', nameEn: 'Repair Delay', nameAr: 'تأخير الإصلاح', departmentId: 'dep_service', branchId: null, isActive: false },
        ],
      });
    }
    if (url.endsWith('/sla/policies')) {
      return jsonResponse({
        items: [{
          id: 'policy_high_intake',
          severity: 'HIGH',
          stage: 'INTAKE',
          branchId: null,
          departmentId: null,
          categoryId: 'cat_service',
          durationMinutes: 480,
          warningPercent: 80,
          branchTimezone: 'Africa/Cairo',
          workingCalendarMode: 'ALWAYS_ON',
          pausePolicy: 'NONE',
          escalationLevel1: 'branch-manager',
          escalationLevel2: null,
          escalationLevel3: null,
          escalationLevel2AfterBreachMinutes: null,
          escalationLevel3AfterBreachMinutes: null,
          totalTargetMinutes: null,
          isActive: true,
        }],
      });
    }
    return jsonResponse({ items: [] });
  };

  const html = renderToStaticMarkup(
    await AdminCategoriesPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(html, /Service Quality/);
  assert.match(html, /Repair Delay/);
  assert.match(html, /Intake/);
  assert.match(html, /480/);
  assert.ok(html.includes(`Africa/Cairo / ${adminCategoriesSlaText.en.modes.ALWAYS_ON}`));
  assert.match(html, /branch-manager/);
  assert.match(html, /Category and SLA changes are saved by the backend and recorded as CONFIG audit entries\./);
  assert.match(html, /name="returnTo"[^>]+value="\/admin\/categories"/);
  assert.equal(calls.length, 4);
  for (const call of calls) {
    assert.deepEqual(call.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
    assert.doesNotMatch(String(call.input), /role|actor|branchId/i);
  }
});

test('admin categories route renders preview states safely', async () => {
  const error = renderToStaticMarkup(
    await AdminCategoriesPage({ searchParams: Promise.resolve({ locale: 'en', admin: 'error' }) }),
  );
  const validation = renderToStaticMarkup(
    await AdminCategoriesPage({ searchParams: Promise.resolve({ locale: 'en', admin: 'validation' }) }),
  );

  assert.match(error, /Admin settings could not be loaded\. Try again\./);
  assert.match(error, /role="alert"/);
  assert.match(validation, /Review category hierarchy, severity value, and SLA duration fields\./);
  assert.match(validation, /role="alert"/);
});

test('admin categories severity SLA source is render-only and does not calculate SLA truth', () => {
  const source = readFileSync('apps/web/src/components/admin-categories-sla/index.tsx', 'utf8');
  const wrapper = readFileSync('apps/web/src/app/admin-categories-sla.tsx', 'utf8');

  assert.match(source, /min-w-\[54rem\]/);
  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie|Date\.now|setInterval|deadlineAt|principal|roleCode|portal|DMS|@|\b\+?\d{10,}\b/i);
  assert.match(wrapper, /components\/admin-categories-sla/);
});

test('admin notification templates screen renders only for admin preview', async () => {
  const admin = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', session: 'signed-in' }) }));
  const staff = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }) }));

  assert.match(admin, /Notification templates/);
  assert.match(admin, /Complaint created/);
  assert.match(admin, /SLA warning/);
  assert.match(admin, /Email, in-app/);
  assert.match(admin, /Arabic \+ English/);
  assert.match(admin, /Template preview/);
  assert.match(admin, /Placeholder tokens/);
  assert.match(admin, /\{\{referenceNumber\}\}/);
  assert.match(admin, /Activate/);
  assert.match(admin, /Deactivate/);
  assert.doesNotMatch(staff, /Notification templates/);
});

test('admin notification templates preview states render safely', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'loading' }) }));
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'error' }) }));
  const success = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'success' }) }));
  const validation = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'validation' }) }));
  const conflict = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'conflict' }) }));

  assert.match(loading, /Loading notification templates\./);
  assert.match(empty, /No notification templates are configured yet\./);
  assert.match(error, /Notification templates could not be loaded\. Try again\./);
  assert.match(success, /Notification template saved\./);
  assert.match(validation, /Review bilingual content, channel, event trigger, and placeholders\./);
  assert.match(conflict, /Template changed by someone else\. Reload before retrying\./);
});

test('Arabic admin notification templates keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', role: 'admin', admin: 'validation' }) }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(adminNotificationTemplatesText.ar.title));
  assert.ok(html.includes(adminNotificationTemplatesText.ar.previewTitle));
  assert.ok(html.includes(adminNotificationTemplatesText.ar.states.validation));
});

test('admin notification templates route renders English and Arabic labels', async () => {
  const english = renderToStaticMarkup(await AdminNotificationTemplatesPage({ searchParams: Promise.resolve({ locale: 'en' }) }));
  const arabic = renderToStaticMarkup(await AdminNotificationTemplatesPage({ searchParams: Promise.resolve({ locale: 'ar' }) }));

  assert.match(english, /dir="ltr"/);
  assert.match(english, /Notification templates/);
  assert.match(english, /Template preview/);
  assert.match(english, /\{\{referenceNumber\}\}/);
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(adminNotificationTemplatesText.ar.title));
  assert.ok(arabic.includes(adminNotificationTemplatesText.ar.previewTitle));
});

test('admin notification templates route renders preview states safely', async () => {
  const error = renderToStaticMarkup(
    await AdminNotificationTemplatesPage({ searchParams: Promise.resolve({ locale: 'en', admin: 'error' }) }),
  );
  const conflict = renderToStaticMarkup(
    await AdminNotificationTemplatesPage({ searchParams: Promise.resolve({ locale: 'en', admin: 'conflict' }) }),
  );

  assert.match(error, /Notification templates could not be loaded\. Try again\./);
  assert.match(error, /role="alert"/);
  assert.match(conflict, /Template changed by someone else\. Reload before retrying\./);
  assert.match(conflict, /role="alert"/);
});

test('admin notification templates source is render-only and placeholder-safe', () => {
  const source = readFileSync('apps/web/src/components/admin-notification-templates/index.tsx', 'utf8');
  const wrapper = readFileSync('apps/web/src/app/admin-notification-templates.tsx', 'utf8');

  assert.match(source, /min-w-\[48rem\]/);
  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie|send[A-Z]|provider|credential|secret|apiKey|token|audit|deliveryLog|portal|DMS|https?:\/\/|@|\b\+?\d{10,}\b/i);
  assert.match(wrapper, /components\/admin-notification-templates/);
});

test('audit viewer renders real rows with filters and export affordance', async () => {
  const html = renderToStaticMarkup(React.createElement(AuditViewer, {
    filters: { actorId: 'usr_admin', eventType: 'SECURITY' },
    locale: 'en',
    result: {
      items: [{
        id: 'aud_1',
        eventType: 'SECURITY',
        action: 'permission_forbidden',
        actorId: 'usr_admin',
        branchId: 'branch_main',
        targetType: 'api_route',
        targetId: '/audit/logs',
        correlationId: 'req_audit_1',
        metadata: { password: '[REDACTED]', safe: 'ok' },
        createdAt: '2026-06-18T10:00:00.000Z',
      }],
      page: 1,
      pageSize: 25,
    },
  }));

  assert.match(html, /Audit viewer/);
  assert.match(html, /Actor ID/);
  assert.match(html, /Event type/);
  assert.match(html, /Target type/);
  assert.match(html, /Correlation ID/);
  assert.match(html, /Export results/);
  assert.match(html, /permission_forbidden/);
  assert.match(html, /req_audit_1/);
  assert.match(html, /\/audit\/export\?actorId=usr_admin&amp;eventType=SECURITY/);
  assert.match(html, /\[REDACTED\]/);
  assert.doesNotMatch(html, /CONFIG_UPDATED|corr-placeholder-001|raw-secret|credential-value/i);
});

test('audit viewer renders only for admin preview without placeholder rows', async () => {
  const admin = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', session: 'signed-in' }) }));
  const staff = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }) }));

  assert.match(admin, /Audit viewer/);
  assert.match(admin, /Actor ID/);
  assert.match(admin, /Event type/);
  assert.match(admin, /Target type/);
  assert.match(admin, /Correlation ID/);
  assert.match(admin, /Export results/);
  assert.match(admin, /Audit entries could not be loaded\. Try again\./);
  assert.match(admin, /Backend search owns redaction, limits, export audit, and authorization\./);
  assert.doesNotMatch(readFileSync('apps/web/src/components/audit-viewer/index.tsx', 'utf8'), /CONFIG_UPDATED|corr-placeholder|placeholder/i);
  assert.doesNotMatch(staff, /Audit viewer/);
});

test('audit viewer preview states render safely', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'loading' }) }));
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'error' }) }));
  const success = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'success' }) }));
  const validation = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'validation' }) }));
  const conflict = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'admin', admin: 'conflict' }) }));

  assert.match(loading, /Loading audit entries\./);
  assert.match(empty, /No audit entries match these filters\./);
  assert.match(error, /Audit entries could not be loaded\. Try again\./);
  assert.match(success, /Audit export request prepared\./);
  assert.match(validation, /Review filter values and date range\./);
  assert.match(conflict, /Audit query changed\. Reload before exporting\./);
});

test('Arabic audit viewer keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', role: 'admin', admin: 'validation' }) }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(auditViewerText.ar.title));
  assert.ok(html.includes(auditViewerText.ar.filters.export));
  assert.ok(html.includes(auditViewerText.ar.states.validation));
});

test('audit route renders English and Arabic audit labels', async () => {
  const english = renderToStaticMarkup(await AuditPage({ searchParams: Promise.resolve({ locale: 'en' }) }));
  const arabic = renderToStaticMarkup(await AuditPage({ searchParams: Promise.resolve({ locale: 'ar', admin: 'validation' }) }));

  assert.match(english, /dir="ltr"/);
  assert.match(english, /Audit viewer/);
  assert.match(english, /Export results/);
  assert.match(english, /Correlation ID/);
  assert.match(english, /You do not have permission to view audit entries\./);
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(auditViewerText.ar.title));
  assert.ok(arabic.includes(auditViewerText.ar.filters.export));
  assert.ok(arabic.includes(auditViewerText.ar.states.validation));
});

test('audit route renders preview states safely', async () => {
  const success = renderToStaticMarkup(await AuditPage({ searchParams: Promise.resolve({ locale: 'en', admin: 'success' }) }));
  const conflict = renderToStaticMarkup(await AuditPage({ searchParams: Promise.resolve({ locale: 'en', admin: 'conflict' }) }));

  assert.match(success, /Audit export request prepared\./);
  assert.match(success, /role="status"/);
  assert.match(conflict, /Audit query changed\. Reload before exporting\./);
  assert.match(conflict, /role="alert"/);
});

test('audit viewer source is render-only and uses safe placeholders', () => {
  const source = readFileSync('apps/web/src/components/audit-viewer/index.tsx', 'utf8');
  const wrapper = readFileSync('apps/web/src/app/audit-viewer.tsx', 'utf8');

  assert.match(source, /min-w-\[64rem\]/);
  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie|createObjectURL|Blob|download|password|otp|token|secret|provider|portal|DMS|@|\b\+?\d{10,}\b/i);
  assert.match(wrapper, /components\/audit-viewer/);
});

test('notification center renders empty state without fallback rows', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }) }));

  assert.match(html, /Notifications/);
  assert.match(html, /Unread/);
  assert.match(html, /Read/);
  assert.match(html, /No notifications right now\./);
  assert.doesNotMatch(html, /CMP-SCOPED-001/);
  assert.doesNotMatch(html, /Mark read/);
  assert.match(html, /Opening a notification only works/);
});

test('notification center preview states render safely', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ notification: 'loading' }) }));
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ notification: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ notification: 'error' }) }));
  const success = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ notification: 'success' }) }));
  const validation = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ notification: 'validation' }) }));
  const conflict = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ notification: 'conflict' }) }));

  assert.match(loading, /Loading notifications\./);
  assert.match(empty, /No notifications right now\./);
  assert.match(error, /Notifications could not be loaded\. Refresh the page or sign in again\./);
  assert.match(success, /Notification marked as read\./);
  assert.match(validation, /This notification cannot be opened safely\./);
  assert.match(conflict, /Notification changed\. Reload before retrying\./);
});

test('Arabic notification center keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', notification: 'validation' }) }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(notificationCenterText.ar.title));
  assert.ok(html.includes(notificationCenterText.ar.states.validation));
});

test('notification center source is render-only and scoped-link safe', () => {
  const source = readFileSync('apps/web/src/components/notification-center/index.tsx', 'utf8');

  assert.match(source, /xl:grid-cols-2/);
  assert.doesNotMatch(source, /[\w.-]+@[\w.-]+/);
  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie|router\.push|window\.location|branchScope|roleCode|password|otp|token|secret|provider|portal|DMS|\b\+?\d{10,}\b/i);
});

test('notifications route renders English notification center labels', async () => {
  const html = renderToStaticMarkup(
    await NotificationsPage({ searchParams: Promise.resolve({ locale: 'en' }) }),
  );

  assert.match(html, /Notifications/);
  assert.match(html, /Unread/);
  assert.match(html, /Read/);
  assert.match(html, /No notifications right now\./);
  assert.doesNotMatch(html, /Mark read/);
  assert.match(html, /Opening a notification only works/);
});

test('notifications route renders fetched task notifications through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const html = renderToStaticMarkup(
    await NotificationsPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async (input, init) => {
        calls.push({ input, init });
        return jsonResponse({
          items: [{
            id: 'notif_task',
            status: 'QUEUED',
            templateCode: 'task.nudge.internal',
            queuedAt: '2026-06-21T09:00:00.000Z',
            payload: { taskId: 'task_sent', title: 'Send finance update', status: 'WAITING' },
          }],
        });
      },
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const call = calls.find((entry) => String(entry.input).endsWith('/notifications'));
  assert.ok(call);
  assert.deepEqual(call.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.match(html, /Send finance update/);
  assert.match(html, /Task link/);
  assert.match(html, /task_sent/);
});

test('notifications route renders Arabic RTL labels', async () => {
  const html = renderToStaticMarkup(
    await NotificationsPage({ searchParams: Promise.resolve({ locale: 'ar', notification: 'validation' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(notificationCenterText.ar.title));
  assert.ok(html.includes(notificationCenterText.ar.states.validation));
});

test('notifications route renders loading empty error and conflict states', async () => {
  const loading = renderToStaticMarkup(
    await NotificationsPage({ searchParams: Promise.resolve({ notification: 'loading' }) }),
  );
  const empty = renderToStaticMarkup(
    await NotificationsPage({ searchParams: Promise.resolve({ notification: 'empty' }) }),
  );
  const error = renderToStaticMarkup(
    await NotificationsPage({ searchParams: Promise.resolve({ notification: 'error' }) }),
  );
  const conflict = renderToStaticMarkup(
    await NotificationsPage({ searchParams: Promise.resolve({ notification: 'conflict' }) }),
  );

  assert.match(loading, /Loading notifications\./);
  assert.match(loading, /role="status"/);
  assert.match(empty, /No notifications right now\./);
  assert.match(error, /Notifications could not be loaded\. Refresh the page or sign in again\./);
  assert.match(error, /role="alert"/);
  assert.match(conflict, /Notification changed\. Reload before retrying\./);
});

test('reports dashboard shows delivered reports first and defers unavailable reports', async () => {
  const management = renderToStaticMarkup(React.createElement(ReportsDashboard, {
    canExport: true,
    catalog: reportCatalogFixture(),
    locale: 'en',
    state: 'ready',
  }));
  const staff = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ role: 'staff', session: 'signed-in' }) }));

  assert.match(management, /Reports dashboard/);
  assert.match(management, /RPT-001/);
  assert.match(management, /RPT-017/);
  assert.match(management, /Deferred reports/);
  assert.match(management, /RPT-002/);
  assert.ok(management.indexOf('RPT-001') < management.indexOf('RPT-002'));
  assert.match(management, /Report data, metrics, filters, and exports remain backend-scoped\./);
  assert.doesNotMatch(staff, /Reports dashboard/);
});

test('reports dashboard preview states render safely', async () => {
  const render = (state: import('../../src/app/reports-dashboard').ReportsFixtureState) => renderToStaticMarkup(React.createElement(ReportsDashboard, {
    canExport: true,
    catalog: reportCatalogFixture(),
    locale: 'en',
    state,
  }));
  const ready = render('ready');
  const loading = render('loading');
  const empty = render('empty');
  const error = render('error');
  const success = render('success');
  const validation = render('validation');
  const denied = render('denied');
  const conflict = render('conflict');

  assert.match(ready, /Export controls are ready\./);
  assert.match(loading, /Loading report entries\./);
  assert.match(empty, /No report entries are configured yet\./);
  assert.match(error, /Reports dashboard could not be loaded\. Try again\./);
  assert.match(success, /Report entry selected\./);
  assert.match(validation, /Report filters are pending backend validation\./);
  assert.match(denied, /You do not have permission to view these reports\./);
  assert.match(conflict, /Report catalog changed\. Reload before continuing\./);
});

test('reports dashboard renders export affordance without file generation', async () => {
  const html = renderToStaticMarkup(React.createElement(ReportsDashboard, {
    canExport: true,
    catalog: { items: [{ id: 'RPT-001', name: 'Open complaints summary', users: 'Managers', requiredFilters: ['date'], status: 'DELIVERED', signoffRequired: false, exportable: true, unavailableReason: null }] },
    locale: 'en',
    state: 'ready',
  }));
  const noExport = renderToStaticMarkup(React.createElement(ReportsDashboard, {
    catalog: { items: [{ id: 'RPT-001', name: 'Open complaints summary', users: 'Managers', requiredFilters: ['date'], status: 'DELIVERED', signoffRequired: false, exportable: true, unavailableReason: null }] },
    locale: 'en',
    state: 'ready',
  }));
  const denied = renderToStaticMarkup(React.createElement(ReportsDashboard, {
    canExport: true,
    catalog: { items: [{ id: 'RPT-001', name: 'Open complaints summary', users: 'Managers', requiredFilters: ['date'], status: 'DELIVERED', signoffRequired: false, exportable: true, unavailableReason: null }] },
    locale: 'en',
    state: 'denied',
  }));

  assert.match(html, /Operational row export/);
  assert.match(html, /generic operational rows, not specialized RPT outputs/);
  assert.match(html, /CSV/);
  assert.match(html, /Excel/);
  assert.match(html, /href="\/reports\/export\?format=csv&amp;locale=en"/);
  assert.match(html, /href="\/reports\/export\?format=excel&amp;locale=en"/);
  assert.doesNotMatch(noExport, /href="\/reports\/export\?format=csv"/);
  assert.match(noExport, /title="Export requires the report export permission\."/);
  assert.match(denied, /disabled[^>]*>Download CSV<\/button>/);
  assert.match(denied, /title="You do not have permission to view these reports\."/);
  assert.match(html, /Exports use backend configured row limits\./);
  assert.match(html, /Export data is RBAC-filtered with the same report scope\./);
  assert.match(html, /Successful exports are audit logged by the backend\./);
});

test('reports dashboard renders real scoped rows from the backend read', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    const url = String(input);
    if (url.endsWith('/auth/me')) return jsonResponse({ user: principal({ roleCode: 'ADMIN', branchId: null }) });
    if (url.endsWith('/reports/dashboard')) {
      return jsonResponse({ summary: { openComplaints: 1, overdueComplaints: 0, slaWarningComplaints: 0, closedComplaints: 0, averageTatHours: 0 } });
    }
    if (url.endsWith('/complaints/form-options')) {
      return jsonResponse({
        branches: [{ id: 'branch_main', code: 'MAIN', nameEn: 'Main Branch', nameAr: 'الفرع الرئيسي' }],
        categories: [{ id: 'cat_engine', code: 'ENGINE', nameEn: 'Engine', nameAr: 'المحرك', departmentId: null, branchId: null }],
        severities: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
      });
    }
    if (url.endsWith('/staff/assignable')) {
      return jsonResponse({
        staff: [{
          userId: 'usr_owner',
          displayName: 'Case Owner',
          displayNameAr: 'مسؤول الحالة',
          role: 'CR Manager',
          roleAr: 'مدير علاقات العملاء',
          branchLabel: 'Main Branch',
          branchLabelAr: 'الفرع الرئيسي',
        }],
      });
    }
    if (url.endsWith('/reports/catalog')) {
      return jsonResponse({
        items: [
          { id: 'RPT-001', name: 'Open complaints summary', users: 'Managers', requiredFilters: ['date', 'branch', 'category', 'severity', 'owner'], status: 'DELIVERED', signoffRequired: false, exportable: true, unavailableReason: null },
          { id: 'RPT-017', name: 'Audit activity report', users: 'Admin', requiredFilters: ['actor', 'action', 'date', 'target'], status: 'DELIVERED', signoffRequired: false, exportable: true, unavailableReason: null },
        ],
      });
    }
    if (url.includes('/reports/kpis')) {
      return jsonResponse({
        kpis: {
          onTimeCompletionPercent: 90,
          activeOverdueCount: 1,
          averageDelayHours: 2,
          customerPromiseKeptPercent: 80,
          reopenedCount: 0,
          reopenRate: 0,
          escalationCount: 1,
          slaBreachRate: 5,
          medianTatHours: 12,
          agingBuckets: { zeroToOneDays: 1, twoToThreeDays: 0, fourToSevenDays: 0, overSevenDays: 0 },
          averageFirstResponseHours: 1,
          averageResolutionHours: 8,
        },
      });
    }
    return jsonResponse({
      items: [{
        id: 'r1',
        referenceNumber: 'CMP-REAL-001',
        branchId: 'branch_main',
        categoryId: 'cat_engine',
        status: 'IN_PROGRESS',
        severity: 'HIGH',
        subject: 'Engine noise',
        ownerId: 'usr_owner',
        displayTimeZone: 'Asia/Riyadh',
        createdAt: '2026-06-19T00:00:00.000Z',
        updatedAt: '2026-06-19T01:00:00.000Z',
      }],
    });
  };
  const html = renderToStaticMarkup(
    await ReportsPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const reportsCall = calls.find((call) => String(call.input).startsWith('http://localhost:3000/reports') && !String(call.input).includes('/reports/'));
  assert.ok(reportsCall);
  assert.equal(String(reportsCall.input), 'http://localhost:3000/reports?limit=17');
  assert.doesNotMatch(String(reportsCall.input), /role|actor|branchId/i);
  assert.deepEqual(reportsCall.init?.headers, {
    Accept: 'application/json',
    cookie: 'cms_staff_session=raw-session',
  });
  assert.match(html, /CMP-REAL-001/);
  assert.match(html, /Engine noise/);
  assert.match(html, /Main Branch \/ Case Owner - CR Manager/);
  assert.match(html, />Engine</);
  assert.doesNotMatch(html, />cat_engine<|branch_main \/ usr_owner/);
  assert.match(html, /In [Pp]rogress/);
  assert.match(html, /RPT-017/);
});

test('reports dashboard keeps catalog fallback when backend denies report rows', async () => {
  const fetchImpl: typeof fetch = async (input) => {
    if (String(input).endsWith('/auth/me')) return jsonResponse({ user: principal({ roleCode: 'ADMIN', branchId: null }) });
    if (String(input).endsWith('/reports/dashboard')) return jsonResponse({ summary: { openComplaints: 0, overdueComplaints: 0, slaWarningComplaints: 0, closedComplaints: 0, averageTatHours: 0 } });
    if (String(input).endsWith('/reports/catalog')) {
      return jsonResponse({
        items: [
          { id: 'RPT-001', name: 'Open complaints summary', users: 'Managers', requiredFilters: ['date', 'branch', 'category', 'severity', 'owner'], status: 'DELIVERED', signoffRequired: false },
          { id: 'RPT-002', name: 'Overdue complaints', users: 'Managers', requiredFilters: ['branch', 'owner', 'severity'], status: 'DEFERRED', signoffRequired: true },
          { id: 'RPT-017', name: 'Audit activity report', users: 'Admin', requiredFilters: ['actor', 'action', 'date', 'target'], status: 'DELIVERED', signoffRequired: false },
        ],
      });
    }
    return jsonResponse({ error: { code: 'RBAC_FORBIDDEN' } }, 403);
  };
  const html = renderToStaticMarkup(
    await ReportsPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(html, /RPT-017/);
  assert.doesNotMatch(html, /CMP-REAL-001/);
});

test('reports route renders guarded catalog delivery statuses when rows are unavailable', async () => {
  const fetchImpl: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/reports/catalog')) {
      return jsonResponse({
        items: [
          { id: 'RPT-001', name: 'Open complaints summary', users: 'Managers', requiredFilters: ['date', 'branch', 'category', 'severity', 'owner'], status: 'DELIVERED', signoffRequired: false },
          { id: 'RPT-002', name: 'Overdue complaints', users: 'Managers', requiredFilters: ['branch', 'owner', 'severity'], status: 'DEFERRED', signoffRequired: true },
          { id: 'RPT-017', name: 'Audit activity report', users: 'Admin', requiredFilters: ['actor', 'action', 'date', 'target'], status: 'DELIVERED', signoffRequired: false },
        ],
      });
    }
    return jsonResponse({ error: { code: 'RBAC_FORBIDDEN' } }, 403);
  };
  const html = renderToStaticMarkup(await ReportsPage({ cookieHeader: 'cms_staff_session=raw-session', fetchImpl, searchParams: Promise.resolve({ locale: 'en' }) }));
  const arabic = renderToStaticMarkup(await ReportsPage({ cookieHeader: 'cms_staff_session=raw-session', fetchImpl, searchParams: Promise.resolve({ locale: 'ar' }) }));

  assert.match(html, /RPT-017/);
  assert.match(html, /Available now/);
  assert.match(html, /Deferred - pending business signoff/);
  assert.match(html, /Date from, Branch, Category, Severity, Owner/);
  assert.doesNotMatch(html, /href="\/reports\/export\?format=csv"/);
  assert.ok(arabic.includes(reportCatalogText.ar[0][1]));
  assert.ok(arabic.includes(reportsDashboardText.ar.filters.branch));
  assert.ok(arabic.includes(reportsDashboardText.ar.filters.owner));
  assert.doesNotMatch(arabic, /Open complaints summary|Managers|date, branch/);
});

test('Arabic reports dashboard keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(React.createElement(ReportsDashboard, {
    catalog: reportCatalogFixture(),
    locale: 'ar',
    state: 'validation',
  }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(reportsDashboardText.ar.title));
  assert.ok(html.includes(reportsDashboardText.ar.export.title));
  assert.ok(html.includes(reportsDashboardText.ar.states.validation));
  assert.ok(html.includes(reportsDashboardText.ar.catalog.deferredTitle));
});

test('reports route renders English and Arabic report labels', async () => {
  const english = renderToStaticMarkup(await ReportsPage({ cookieHeader: '', searchParams: Promise.resolve({ locale: 'en' }) }));
  const arabic = renderToStaticMarkup(
    await ReportsPage({ cookieHeader: '', searchParams: Promise.resolve({ locale: 'ar', reports: 'validation' } as never) }),
  );

  assert.match(english, /dir="ltr"/);
  assert.match(english, /Reports dashboard/);
  assert.match(english, /Operational row export/);
  assert.doesNotMatch(english, /RPT-017/);
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(reportsDashboardText.ar.title));
  assert.ok(arabic.includes(reportsDashboardText.ar.export.title));
  assert.doesNotMatch(arabic, new RegExp(reportsDashboardText.ar.states.validation));
});

test('reports route renders real scoped rows through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    const url = String(input);
    if (url.endsWith('/auth/me')) return jsonResponse({ user: principal({ roleCode: 'ADMIN', branchId: null }) });
    if (url.includes('/reports/kpis')) {
      return jsonResponse({
        kpis: {
          onTimeCompletionPercent: 87.5,
          activeOverdueCount: 3,
          averageDelayHours: 1.75,
          customerPromiseKeptPercent: 92,
          reopenedCount: 2,
          reopenRate: 50,
          escalationCount: 4,
          slaBreachRate: 25,
          medianTatHours: 18.5,
          agingBuckets: { zeroToOneDays: 1, twoToThreeDays: 2, fourToSevenDays: 3, overSevenDays: 4 },
          averageFirstResponseHours: 0.5,
          averageResolutionHours: 12.25,
        },
      });
    }
    if (url.endsWith('/complaints/form-options')) {
      return jsonResponse({
        branches: [{ id: 'branch_report', code: 'REPORT', nameEn: 'Reports Branch', nameAr: 'فرع التقارير' }],
        categories: [{ id: 'cat_report', code: 'REPORT', nameEn: 'Reports Category', nameAr: 'تصنيف التقارير', departmentId: null, branchId: null }],
        severities: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
      });
    }
    if (url.endsWith('/staff/assignable')) {
      return jsonResponse({
        staff: [{
          userId: 'usr_report',
          displayName: 'Reports Owner',
          displayNameAr: 'مسؤول التقارير',
          role: 'CR Manager',
          roleAr: 'مدير علاقات العملاء',
          branchLabel: 'Reports Branch',
          branchLabelAr: 'فرع التقارير',
        }],
      });
    }
    if (url.endsWith('/reports/catalog')) {
      return jsonResponse({
        items: [
          { id: 'RPT-001', name: 'Open complaints summary', users: 'Managers', requiredFilters: ['date', 'branch', 'category', 'severity', 'owner'], status: 'DELIVERED', signoffRequired: false, exportable: true, unavailableReason: null },
          { id: 'RPT-017', name: 'Audit activity report', users: 'Admin', requiredFilters: ['actor', 'action', 'date', 'target'], status: 'DELIVERED', signoffRequired: false, exportable: true, unavailableReason: null },
        ],
      });
    }
    return jsonResponse({
      items: [{
        id: 'rpt_route_1',
        referenceNumber: 'CMP-RPT-ROUTE-001',
        branchId: 'branch_report',
        categoryId: 'cat_report',
        status: 'IN_PROGRESS',
        severity: 'HIGH',
        subject: 'Route report row',
        ownerId: 'usr_report',
        displayTimeZone: 'Asia/Riyadh',
        createdAt: '2026-06-20T00:00:00.000Z',
        updatedAt: '2026-06-20T10:00:00.000Z',
      }],
    });
  };
  const html = renderToStaticMarkup(
    await ReportsPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en', branchId: 'branch_report', categoryId: 'cat_report', dateFrom: '2026-06-01', dateTo: '2026-06-30', departmentId: 'dept_report', ownerId: 'usr_report', severity: 'HIGH' }),
    }),
  );

  const reportsCall = calls.find((call) => String(call.input).startsWith('http://localhost:3000/reports?'));
  const kpisCall = calls.find((call) => String(call.input).includes('/reports/kpis'));
  const optionsCall = calls.find((call) => String(call.input).endsWith('/complaints/form-options'));
  const staffCall = calls.find((call) => String(call.input).endsWith('/staff/assignable'));
  assert.ok(reportsCall);
  assert.ok(kpisCall);
  assert.ok(optionsCall);
  assert.ok(staffCall);
  assert.deepEqual(reportsCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.deepEqual(kpisCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.deepEqual(optionsCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.deepEqual(staffCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.match(String(reportsCall.input), /branchId=branch_report/);
  assert.match(String(reportsCall.input), /categoryId=cat_report/);
  assert.match(String(reportsCall.input), /dateFrom=2026-06-01/);
  assert.match(String(reportsCall.input), /dateTo=2026-06-30/);
  assert.match(String(reportsCall.input), /departmentId=dept_report/);
  assert.match(String(reportsCall.input), /ownerId=usr_report/);
  assert.match(String(reportsCall.input), /severity=HIGH/);
  assert.doesNotMatch(String(reportsCall.input), /role|actor|token|credential/i);
  assert.equal(new URL(String(kpisCall.input)).searchParams.get('branchId'), 'branch_report');
  assert.doesNotMatch(String(kpisCall.input), /role|actor|owner|token|credential/i);
  assert.match(html, /CMP-RPT-ROUTE-001/);
  assert.match(html, /Route report row/);
  assert.match(html, /Reports Branch \/ Reports Owner - CR Manager/);
  assert.match(html, /Reports Category/);
  assert.match(html, /Owner filter: Reports Owner - CR Manager - Reports Branch/);
  assert.doesNotMatch(html, /name="ownerLabel"/);
  assert.match(html, /href="\/reports\/export\?format=csv&amp;branchId=branch_report&amp;categoryId=cat_report&amp;dateFrom=2026-06-01&amp;dateTo=2026-06-30&amp;departmentId=dept_report&amp;ownerId=usr_report&amp;severity=HIGH&amp;locale=en"/);
  assert.match(html, /name="severity"/);
  assert.match(html, /name="dateFrom"/);
  assert.match(html, /value="2026-06-01"/);
  assert.match(html, /name="departmentId"/);
  assert.doesNotMatch(html, />dept_report<\/option>/);
  assert.doesNotMatch(html, /branch_report \/ usr_report|>cat_report</);
  assert.match(html, /In [Pp]rogress/);
  assert.match(html, /Accountability KPIs/);
  assert.match(html, /87\.5%/);
  assert.match(html, /SLA breach rate/);
  assert.match(html, /25%/);
  assert.match(html, /Median TAT/);
  assert.match(html, /18\.5 h/);
  assert.match(html, /Reopen rate/);
  assert.match(html, /50%/);
  assert.match(html, /Reopen events/);
  assert.match(html, /Aging 7\+ days/);
  assert.match(html, /4/);
  assert.match(html, /Active overdue/);
  assert.match(html, /3/);
  assert.match(html, /0\.5 h/);
  assert.match(html, /12\.25 h/);
  assert.match(html, /RPT-017/);
});

test('reports route handles KPI denial without exposing privileged values', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).includes('/reports/kpis')) return jsonResponse({ error: { code: 'RBAC_FORBIDDEN' } }, 403);
    return jsonResponse({ items: [] });
  };
  const html = renderToStaticMarkup(
    await ReportsPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const kpisCall = calls.find((call) => String(call.input).includes('/reports/kpis'));
  assert.ok(kpisCall);
  assert.deepEqual(kpisCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.doesNotMatch(String(kpisCall.input), /role|actor|branchId|owner|token|credential/i);
  assert.match(html, /KPI values are unavailable for this session or role\./);
  assert.doesNotMatch(html, /87\.5%|12\.25 h/);
});

test('reports dashboard source is render-only and placeholder-safe', () => {
  const source = readFileSync('apps/web/src/components/reports-dashboard/index.tsx', 'utf8');
  const i18n = readFileSync('apps/web/src/i18n/staff-reports-dashboard.ts', 'utf8');
  const wrapper = readFileSync('apps/web/src/app/reports-dashboard.tsx', 'utf8');

  assert.match(source, /reportCatalogText/);
  assert.match(i18n, /RPT-017/);
  assert.match(source, /min-w-\[56rem\]/);
  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie|Chart|canvas|createObjectURL|Blob|download|branchScope|roleCode|customerPhone|password|otp|token|secret|provider|portal|DMS-[A-Z0-9]+|@|\b\+?\d{10,}\b/i);
  assert.match(wrapper, /components\/reports-dashboard/);
});

test('customer vehicle lookup defaults to disabled manual-DMS pilot mode', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', lookup: 'disabled' }) }));

  assert.match(html, /Customer and vehicle lookup/);
  assert.match(html, /Phone/);
  assert.match(html, /Customer number/);
  assert.match(html, /Customer name/);
  assert.match(html, /VIN/);
  assert.match(html, /DMS lookup is disabled\. Continue with manual customer details\./);
  assert.match(html, /DMS disabled/);
  assert.doesNotMatch(html, /Search DMS/);
  assert.match(html, /Manual fallback/);
  assert.match(html, /Continue manually/);
});

test('customer vehicle lookup disabled result uses safe source badges only', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', lookup: 'disabled' }) }));

  assert.match(html, /DMS lookup is disabled\. Continue with manual customer details\./);
  assert.match(html, /Local source/);
  assert.match(html, /DMS source/);
  assert.match(html, /Manual source/);
  assert.doesNotMatch(html, /Matched customer placeholder/);
  assert.doesNotMatch(html, /Vehicle profile placeholder/);
  assert.doesNotMatch(html, /@/);
  assert.doesNotMatch(html, /\b\+?\d{10,}\b/);
  assert.doesNotMatch(html, /DMS-[A-Z0-9]+/);
});

test('Arabic customer vehicle lookup keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', lookup: 'disabled' }) }));

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.lookup.title));
  assert.ok(html.includes(staffShellText.ar.lookup.fields.customerNumber));
  assert.ok(html.includes(staffShellText.ar.lookup.states.disabled));
  assert.ok(html.includes(staffShellText.ar.lookup.manualTitle));
});

test('customer vehicle lookup preview states render lookup outcomes and errors', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ lookup: 'loading' }) }));
  const none = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ lookup: 'none' }) }));
  const match = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ lookup: 'match' }) }));
  const multiple = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ lookup: 'multiple' }) }));
  const down = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ lookup: 'down' }) }));
  const disabled = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ lookup: 'disabled' }) }));
  const validation = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ lookup: 'validation' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ lookup: 'error' }) }));

  assert.match(loading, /Searching customer and vehicle records\./);
  assert.match(none, /No match found\. Continue with manual customer details\./);
  assert.match(match, /One match found\. Review the name and vehicle, then use it\./);
  assert.match(match, /Use this match/);
  assert.match(match, /Matched customer ID/);
  assert.match(match, /cust_cust-100/);
  assert.match(match, /Matched vehicle ID/);
  assert.match(match, /CUST-100/);
  assert.match(multiple, /More than one match found\. Choose the correct customer and vehicle\./);
  assert.match(multiple, /CUST-101/);
  assert.match(down, /DMS is unavailable\. Continue manually or try again\./);
  assert.match(disabled, /DMS lookup is disabled\. Continue with manual customer details\./);
  assert.match(validation, /Enter at least one search value\./);
  assert.match(error, /Lookup failed\. Continue manually or try again\./);
  assert.match(error, /role="alert"/);
});

test('provenance correction applies selected DMS local IDs only when present', () => {
  const current: CorrectionFields = {
    clearVehicleId: true,
    customerId: 'cust_current',
    customerSource: 'MANUAL',
    manualCustomer: true,
    manualVehicle: true,
    vehicleDataUnavailableReason: 'missing vehicle',
    vehicleId: 'veh_current',
    vehicleRelated: false,
    vehicleSource: 'MANUAL',
  };

  assert.deepEqual(applyDmsMatchToCorrectionFields(current, {
    customerId: 'cust_local_1',
    customerCode: 'DMS-100',
    customerName: 'Nadia Saleh',
    primaryPhone: '+201001112222',
    vehicleId: 'veh_local_1',
    vin: 'WBA12345678900001',
    source: 'DMS',
  }), {
    ...current,
    clearVehicleId: false,
    customerId: 'cust_local_1',
    customerSource: 'DMS',
    manualCustomer: false,
    manualVehicle: false,
    vehicleDataUnavailableReason: '',
    vehicleId: 'veh_local_1',
    vehicleRelated: true,
    vehicleSource: 'DMS',
  });

  assert.deepEqual(applyDmsMatchToCorrectionFields(current, {
    customerCode: 'DMS-100',
    customerName: 'Nadia Saleh',
    primaryPhone: '+201001112222',
    vin: 'WBA12345678900001',
    source: 'DMS',
  }).customerId, 'cust_current');
});

test('complaint new route renders English customer vehicle lookup panel', async () => {
  const html = renderToStaticMarkup(
    await NewComplaintPage({ searchParams: Promise.resolve({ locale: 'en' }) }),
  );

  assert.match(html, /Customer and vehicle lookup/);
  assert.match(html, /Phone/);
  assert.match(html, /Customer number/);
  assert.match(html, /Customer name/);
  assert.match(html, /VIN/);
  assert.match(html, /Lookup is not ready yet\. Continue with manual customer details\./);
  assert.match(html, /Search DMS/);
  assert.match(html, /name="vin"/);
  assert.match(html, /Local source/);
  assert.match(html, /DMS source/);
  assert.match(html, /Manual source/);
  assert.match(html, /Manual fallback/);
  assert.match(html, /Continue manually/);
});

test('complaint new route keeps Arabic RTL lookup labels', async () => {
  const html = renderToStaticMarkup(
    await NewComplaintPage({ searchParams: Promise.resolve({ locale: 'ar' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.lookup.title));
  assert.ok(html.includes(staffShellText.ar.lookup.fields.customerNumber));
  assert.ok(html.includes(staffShellText.ar.lookup.states.idle));
  assert.ok(html.includes(staffShellText.ar.lookup.actions.search));
});

test('complaint new route renders lookup loading and error roles', async () => {
  const loading = renderToStaticMarkup(
    React.createElement(ComplaintIntakeWorkspace, { locale: 'en', lookupState: 'loading' }),
  );
  const error = renderToStaticMarkup(
    React.createElement(ComplaintIntakeWorkspace, { locale: 'en', lookupState: 'error' }),
  );

  assert.match(loading, /Searching customer and vehicle records\./);
  assert.match(loading, /role="status"/);
  assert.match(error, /Lookup failed\. Continue manually or try again\./);
  assert.match(error, /role="alert"/);
});

test('complaint new route keeps creation available when DMS lookup is disabled', async () => {
  const html = renderToStaticMarkup(
    await NewComplaintPage({ searchParams: Promise.resolve({ locale: 'en', lookup: 'disabled' }) }),
  );

  assert.match(html, /Lookup is not ready yet\. Continue with manual customer details\./);
  assert.match(html, /Manual fallback/);
  assert.match(html, /Create complaint/);
  assert.match(html, /No lookup match selected\. Manual source will be submitted\./);
  assert.equal((html.match(/type="file"/g) ?? []).length, 1);
});

test('customer vehicle lookup source does not use APIs or browser storage', () => {
  const source = readFileSync('apps/web/src/components/customer-vehicle-lookup/index.tsx', 'utf8');
  const wrapper = readFileSync('apps/web/src/app/customer-vehicle-lookup.tsx', 'utf8');

  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie/);
  assert.doesNotMatch(source, /roleCode|principal|branchScope|actorId|ownerId|workflow|password|otp|token|secret|provider/i);
  assert.match(wrapper, /components\/customer-vehicle-lookup/);
});

test('complaint create form renders required complaint fields', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en' }) }));

  assert.match(html, /Create complaint/);
  assert.match(html, /Customer name/);
  assert.match(html, /Customer phone/);
  assert.match(html, /Customer number/);
  assert.match(html, /Category/);
  assert.doesNotMatch(html, /Subcategory/);
  assert.match(html, /Severity/);
  assert.match(html, /Branch/);
  assert.match(html, /Incident date/);
  assert.match(html, /Subject/);
  assert.match(html, /Description/);
  assert.match(html, /Vehicle-related complaint/);
  assert.match(html, /Vehicle VIN/);
  assert.match(html, /Submit complaint/);
});

test('complaint create form renders localized field validation messages', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', create: 'validation' }) }),
  );

  assert.match(html, /This field is required\./);
  assert.match(html, /VIN is required when the complaint is vehicle-related\./);
});

test('complaint create form keeps editable fields visible in success and error states', async () => {
  const success = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', create: 'success' }) }),
  );
  const error = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', create: 'error' }) }),
  );

  assert.match(success, /Complaint created/);
  assert.match(success, /Reference: CMP-2026-001/);
  assert.ok(success.includes(`Status: ${complaintStatusLabel('en', 'SUBMITTED')}`));
  assert.match(success, /name="subject"/);
  assert.match(success, /name="description"/);
  assert.match(error, /Complaint could not be submitted\. Review the details and try again\./);
  assert.match(error, /name="subject"/);
  assert.match(error, /name="description"/);
  assert.match(error, /role="alert"/);
});

test('complaint create form renders loading and network failure states', async () => {
  const loading = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', create: 'loading' }) }));
  const network = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en', create: 'network' }) }));

  assert.match(loading, /Submitting complaint\./);
  assert.match(loading, /disabled=""/);
  assert.match(network, /Unable to reach server\. Try again\./);
  assert.match(network, /name="subject"/);
  assert.match(network, /role="alert"/);
});

test('Arabic complaint create form keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', create: 'validation' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.createForm.title));
  assert.ok(html.includes(staffShellText.ar.createForm.fields.category));
  assert.ok(html.includes(complaintCreateText.ar.fields.customerName));
  assert.ok(html.includes(staffShellText.ar.createForm.validation.required));
});

test('complaint new route renders lookup and complaint create form together', async () => {
  const html = renderToStaticMarkup(
    React.createElement(ComplaintIntakeWorkspace, { locale: 'en', createState: 'validation' }),
  );

  assert.match(html, /Customer and vehicle lookup/);
  assert.match(html, /Create complaint/);
  assert.match(html, /Customer name/);
  assert.match(html, /Customer phone/);
  assert.match(html, /Customer number/);
  assert.match(html, /Category/);
  assert.doesNotMatch(html, /Subcategory/);
  assert.match(html, /Severity/);
  assert.match(html, /Branch/);
  assert.match(html, /Incident date/);
  assert.match(html, /Subject/);
  assert.match(html, /Description/);
  assert.match(html, /Vehicle-related complaint/);
  assert.match(html, /Vehicle VIN/);
  assert.match(html, /This field is required\./);
});

test('complaint new route renders real branch category and severity options from the backend', async () => {
  const fetchImpl: typeof fetch = async (input, init) => {
    assert.equal(String(input), 'http://localhost:3000/complaints/form-options');
    assert.deepEqual(init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
    return jsonResponse({
      branches: [{ id: 'branch_main', code: 'MAIN', nameEn: 'Main Branch', nameAr: 'الفرع الرئيسي' }],
      categories: [{ id: 'cat_engine', code: 'ENGINE', nameEn: 'Engine & Mechanical', nameAr: 'المحرك', departmentId: null, branchId: null }],
      severities: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
    });
  };
  const html = renderToStaticMarkup(
    await NewComplaintPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(html, /Main Branch/);
  assert.match(html, /Engine &amp; Mechanical/);
  assert.match(html, /CRITICAL/);
  assert.match(html, /LOW/);
  assert.doesNotMatch(html, /Sample option/);
});

test('complaint new route keeps Arabic RTL complaint create labels', async () => {
  const html = renderToStaticMarkup(
    React.createElement(ComplaintIntakeWorkspace, { locale: 'ar', createState: 'validation' }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.createForm.title));
  assert.ok(html.includes(complaintCreateText.ar.fields.customerName));
  assert.ok(html.includes(staffShellText.ar.createForm.validation.required));
});

test('complaint create validation does not inject sample field values', async () => {
  const html = renderToStaticMarkup(
    React.createElement(ComplaintIntakeWorkspace, { locale: 'en', createState: 'validation' }),
  );

  assert.match(html, /Review the highlighted fields\./);
  assert.doesNotMatch(html, /Faisal Al-Otaibi|\+966500000001|SEEDDEMO00001|Service concern|2026-06-19/);
});

test('complaint new route renders Arabic option labels from backend data', async () => {
  const fetchImpl: typeof fetch = async () => jsonResponse({
    branches: [{ id: 'branch_ar', code: 'AR', nameEn: 'English Branch', nameAr: 'فرع عربي' }],
    categories: [{ id: 'cat_ar', code: 'AR', nameEn: 'English Category', nameAr: 'تصنيف عربي', departmentId: null, branchId: null }],
    severities: ['HIGH'],
  });
  const html = renderToStaticMarkup(
    await NewComplaintPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'ar' }),
    }),
  );

  assert.ok(html.includes('فرع عربي'));
  assert.ok(html.includes('تصنيف عربي'));
  assert.ok(html.includes(complaintCreateText.ar.severityLabels.HIGH));
  assert.doesNotMatch(html, /English Branch|English Category/);
});

test('complaint new route renders create success loading and network states', async () => {
  const success = renderToStaticMarkup(
    React.createElement(ComplaintIntakeWorkspace, { locale: 'en', createState: 'success' }),
  );
  const loading = renderToStaticMarkup(
    React.createElement(ComplaintIntakeWorkspace, { locale: 'en', createState: 'loading' }),
  );
  const network = renderToStaticMarkup(
    React.createElement(ComplaintIntakeWorkspace, { locale: 'en', createState: 'network' }),
  );

  assert.match(success, /Complaint created/);
  assert.match(success, /role="status"/);
  assert.match(loading, /Submitting complaint\./);
  assert.match(loading, /role="status"/);
  assert.match(network, /Unable to reach server\. Try again\./);
  assert.match(network, /role="alert"/);
});

test('complaint create form builds the backend request without client authority fields', () => {
  const formData = new FormData();
  formData.set('customerName', ' Faisal Al-Otaibi ');
  formData.set('customerPhone', '+966500000001');
  formData.set('customerNumber', '');
  formData.set('categoryId', 'cat_parent');
  formData.set('subcategoryId', 'cat_engine');
  formData.set('description', ' Engine makes a knocking noise. ');
  formData.set('incidentAt', '2026-06-19');
  formData.set('subject', ' Engine noise ');
  formData.set('severity', 'HIGH');
  formData.set('branchId', 'branch_main');
  formData.set('vehicleRelated', 'on');
  formData.set('vehicleVin', 'SEEDDEMO00001');

  const submission = buildStaffComplaintCreateSubmission(formData);
  const body = submission.complaint as Record<string, unknown>;

  assert.equal(submission.branchId, 'branch_main');
  assert.deepEqual(submission.complaint, {
    customerName: 'Faisal Al-Otaibi',
    customerPhone: '+966500000001',
    customerNumber: null,
    categoryId: 'cat_parent',
    subcategoryId: 'cat_engine',
    description: 'Engine makes a knocking noise.',
    incidentAt: '2026-06-19T00:00:00.000Z',
    subject: 'Engine noise',
    severity: 'HIGH',
    vehicleRelated: true,
    vehicleVin: 'SEEDDEMO00001',
    vehicleId: null,
  });
  assert.equal('role' in body, false);
  assert.equal('actorId' in body, false);
  assert.equal('workflow' in body, false);
  assert.equal('status' in body, false);
  assert.equal('branchId' in body, false);
  assert.equal('token' in body, false);
  assert.equal('credentials' in body, false);
});

test('complaint create form uses selected DMS match as source metadata', () => {
  const match = {
    customerCode: 'CUST-100',
    customerName: 'Nadia Saleh',
    primaryPhone: '+201001112222',
    vin: 'WBA12345678900001',
    plateNumber: 'EG-123',
    brand: 'Toyota',
    model: 'Corolla',
    modelYear: 2023,
    source: 'DMS' as const,
  };
  const html = renderToStaticMarkup(
    React.createElement(ComplaintCreateForm, { locale: 'en', lookupSelection: { source: 'DMS', match } }),
  );

  assert.match(html, /DMS match selected\. DMS source will be submitted\./);
  assert.match(html, /value="Nadia Saleh"/);
  assert.match(html, /value="\+201001112222"/);
  assert.match(html, /value="CUST-100"/);
  assert.match(html, /value="WBA12345678900001"/);
  assert.match(html, /type="hidden" name="customerSource" value="DMS"/);
  assert.match(html, /type="hidden" name="vehicleSource" value="DMS"/);

  const formData = new FormData();
  formData.set('customerName', match.customerName);
  formData.set('customerPhone', match.primaryPhone);
  formData.set('customerNumber', match.customerCode);
  formData.set('customerSource', 'DMS');
  formData.set('categoryId', 'cat_parent');
  formData.set('subcategoryId', 'cat_engine');
  formData.set('description', 'Engine makes a knocking noise.');
  formData.set('incidentAt', '2026-06-19');
  formData.set('subject', 'Engine noise');
  formData.set('severity', 'HIGH');
  formData.set('branchId', 'branch_main');
  formData.set('vehicleRelated', 'on');
  formData.set('vehicleVin', match.vin);
  formData.set('vehiclePlate', match.plateNumber);
  formData.set('vehicleBrand', match.brand);
  formData.set('vehicleModel', match.model);
  formData.set('vehicleModelYear', String(match.modelYear));
  formData.set('vehicleSource', 'DMS');

  assert.deepEqual(buildStaffComplaintCreateSubmission(formData).complaint, {
    customerName: 'Nadia Saleh',
    customerPhone: '+201001112222',
    customerNumber: 'CUST-100',
    customerSource: 'DMS',
    categoryId: 'cat_parent',
    subcategoryId: 'cat_engine',
    description: 'Engine makes a knocking noise.',
    incidentAt: '2026-06-19T00:00:00.000Z',
    subject: 'Engine noise',
    severity: 'HIGH',
    vehicleRelated: true,
    vehicleVin: 'WBA12345678900001',
    vehicleId: null,
    vehiclePlate: 'EG-123',
    vehicleBrand: 'Toyota',
    vehicleModel: 'Corolla',
    vehicleModelYear: 2023,
    vehicleSource: 'DMS',
  });
});

test('complaint create form exposes booking make/model selectors and optional year', () => {
  const html = renderToStaticMarkup(React.createElement(ComplaintCreateForm, { locale: 'en' }));
  assert.match(html, /Vehicle make/);
  assert.match(html, /Vehicle model \/ type/);
  assert.match(html, /Vehicle year \(optional\)/);
  assert.match(html, /name="vehicleBrand"/);
  assert.match(html, /name="vehicleModel"/);
  assert.match(html, /name="vehicleModelYear"/);

  const formData = new FormData();
  formData.set('customerName', 'New customer');
  formData.set('customerPhone', '+962790000001');
  formData.set('categoryId', 'cat_service');
  formData.set('description', 'New issue with the vehicle.');
  formData.set('incidentAt', '2026-11-01');
  formData.set('severity', 'MEDIUM');
  formData.set('branchId', 'branch_main');
  formData.set('vehicleRelated', 'on');
  formData.set('vehicleVin', 'NEWVIN000000001');
  formData.set('vehicleBrand', 'Toyota');
  formData.set('vehicleModel', 'Corolla');
  formData.set('vehicleModelYear', '2025');
  const complaint = buildStaffComplaintCreateSubmission(formData).complaint;
  assert.equal(complaint.vehicleBrand, 'Toyota');
  assert.equal(complaint.vehicleModel, 'Corolla');
  assert.equal(complaint.vehicleModelYear, 2025);
});

test('completed complaint status displays Completed in English and Arabic', () => {
  assert.equal(complaintStatusLabel('en', 'COMPLETED'), 'Completed');
  assert.equal(complaintStatusLabel('ar', 'COMPLETED'), 'مكتملة');
  assert.doesNotMatch(complaintStatusLabel('en', 'COMPLETED'), /Customer Contacted/);
});

test('complaint audit log is collapsed by default and hides rows without audit permission', () => {
  const audit = {
    status: 'ready' as const,
    data: {
      items: [{ id: 'aud_1', eventType: 'COMPLAINT', action: 'complaint_created', actorId: 'usr_1', actorName: 'Case Owner', actorNameAr: 'مسؤول الشكوى', branchId: 'branch_1', branchName: 'Main Branch', branchNameAr: 'الفرع الرئيسي', displayTimeZone: 'Asia/Amman', targetType: 'complaint', targetId: 'cmp_1', correlationId: 'corr_1', metadata: {}, createdAt: '2026-11-01T08:00:00.000Z' }],
      page: 1,
      pageSize: 25,
    },
  };
  const english = renderToStaticMarkup(React.createElement(ComplaintAuditLogSection, { audit, locale: 'en' }));
  const arabic = renderToStaticMarkup(React.createElement(ComplaintAuditLogSection, { audit, locale: 'ar' }));
  const denied = renderToStaticMarkup(React.createElement(ComplaintAuditLogSection, { audit: { status: 'denied' }, locale: 'en' }));

  assert.match(english, /<details class="/);
  assert.doesNotMatch(english, /<details[^>]*\sopen/);
  assert.match(english, /Case Owner/);
  assert.ok(arabic.includes('سجل التدقيق'));
  assert.equal(denied, '');
});

test('complaint create form source submits only through the staff write helper', () => {
  const source = readFileSync('apps/web/src/components/complaint-create-form/index.tsx', 'utf8');
  const wrapper = readFileSync('apps/web/src/app/complaint-create-form.tsx', 'utf8');

  assert.match(source, /createStaffComplaint/);
  assert.match(source, /uploadStaffComplaintAttachments/);
  assert.doesNotMatch(source, /fetch\(|localStorage|sessionStorage|document\.cookie/);
  assert.doesNotMatch(source, /roleId|actorId|workflow|ownerId|session|token|credentials/);
  assert.match(wrapper, /components\/complaint-create-form/);
});

test('complaint create form renders intake attachment upload and success count', async () => {
  const base = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en' }) }));
  const success = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ create: 'success', locale: 'en' }) }));

  assert.ok(base.includes(complaintCreateText.en.attachments.label));
  assert.ok(base.includes(complaintCreateText.en.attachments.rules));
  assert.match(base, /name="attachments"/);
  assert.match(base, /multiple=""/);
  assert.ok(success.includes(`${complaintCreateText.en.attachments.uploaded}: 1.`));
});

test('attachment panel renders upload controls and file rules', async () => {
  const html = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ locale: 'en' }) }));

  assert.match(html, /Attachments/);
  assert.match(html, /type="file"/);
  assert.match(html, /PDF, PNG, or JPG only/);
  assert.match(html, /Maximum size follows the backend policy/);
  assert.match(html, /Do not upload credentials or secrets/);
});

test('attachment panel renders scan status states', async () => {
  const pending = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'pending' }) }),
  );
  const clean = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'clean' }) }));
  const rejected = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'rejected' }) }),
  );

  assert.match(pending, /Scan pending/);
  assert.match(clean, /Scan clean/);
  assert.match(rejected, /Scan rejected/);
});

test('attachment panel renders loading empty and error states', async () => {
  const loading = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'loading' }) }),
  );
  const empty = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'empty' }) }));
  const error = renderToStaticMarkup(await StaffShellPage({ searchParams: Promise.resolve({ attachment: 'error' }) }));

  assert.match(loading, /Preparing attachment panel\./);
  assert.match(empty, /No attachment selected yet\./);
  assert.match(error, /Attachment panel could not be prepared\./);
  assert.match(error, /role="alert"/);
});

test('Arabic attachment panel keeps RTL localized labels', async () => {
  const html = renderToStaticMarkup(
    await StaffShellPage({ searchParams: Promise.resolve({ locale: 'ar', attachment: 'clean' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(attachmentText.ar.title));
  assert.ok(html.includes(attachmentText.ar.fileRules[0]));
  assert.ok(html.includes(attachmentText.ar.scan.clean));
});

test('complaint new route renders only the real intake attachment input', async () => {
  const base = renderToStaticMarkup(
    await NewComplaintPage({ searchParams: Promise.resolve({ locale: 'en', attachment: 'clean' }) }),
  );

  assert.match(base, /Customer and vehicle lookup/);
  assert.match(base, /Create complaint/);
  assert.ok(base.includes(complaintCreateText.en.attachments.label));
  assert.equal((base.match(/type="file"/g) ?? []).length, 1);
  assert.doesNotMatch(base, /Scan clean|Preparing attachment panel|Attachment panel could not be prepared/);
});

test('complaint new route keeps Arabic RTL intake attachment label', async () => {
  const html = renderToStaticMarkup(
    await NewComplaintPage({ searchParams: Promise.resolve({ locale: 'ar', attachment: 'rejected' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(complaintCreateText.ar.attachments.label));
  assert.ok(!html.includes(attachmentText.ar.scan.rejected));
  assert.ok(!html.includes(confirmationText.ar.attachmentReject.title));
});

test('attachment panel source does not upload read or expose file URLs', () => {
  const source = readFileSync('apps/web/src/components/attachment-upload-panel/index.tsx', 'utf8');
  const wrapper = readFileSync('apps/web/src/app/attachment-upload-panel.tsx', 'utf8');

  assert.doesNotMatch(source, /fetch\(|FileReader|createObjectURL|localStorage|sessionStorage|document\.cookie|https?:\/\//);
  assert.doesNotMatch(source, /roleCode|principal|branchScope|actorId|ownerId|workflow|password|otp|token|secret|provider/i);
  assert.match(wrapper, /components\/attachment-upload-panel/);
});

// ---- (staff)/complaints route: golden screen ----

test('work queue component source has no hardcoded data no PreviewState and no private paths', () => {
  const source = readFileSync('apps/web/src/components/work-queue/index.tsx', 'utf8');

  assert.doesNotMatch(source, /CMP-2026-/);
  assert.doesNotMatch(source, /[\w.-]+@[\w.-]+/);
  assert.doesNotMatch(source, /\b\+?\d{10,}\b/);
  assert.doesNotMatch(source, /VIN|audit|internal comment|portal|document\.cookie|localStorage|sessionStorage|fetch\(/i);
  assert.doesNotMatch(source, /QueuePreviewState|PreviewState/);
});

test('complaints route renders English work queue filters and pagination', async () => {
  const html = renderToStaticMarkup(
    await ComplaintsPage({ cookieHeader: '', searchParams: Promise.resolve({ locale: 'en' }) }),
  );

  assert.match(html, /Cases/);
  assert.match(html, /Branch-scoped cases/);
  assert.match(html, /Status/);
  assert.match(html, /Severity/);
  assert.match(html, /Due status/);
  assert.match(html, /Search/);
  assert.match(html, /Page 1/);
  assert.match(html, /Previous/);
  assert.match(html, /Next/);
});

test('complaints route renders Arabic RTL work queue labels', async () => {
  const html = renderToStaticMarkup(
    await ComplaintsPage({ cookieHeader: '', searchParams: Promise.resolve({ locale: 'ar' }) }),
  );

  assert.ok(html.includes(staffShellText.ar.workQueue.title));
  assert.ok(html.includes(staffShellText.ar.workQueue.filters.severity));
  assert.ok(html.includes(`${staffShellText.ar.workQueue.pagination.page} 1`));
});

test('complaints route renders colored severity and status badges for real rows', async () => {
  const fetchImpl: typeof fetch = async (input) => {
    if (String(input).includes('/complaints/search')) {
      return jsonResponse({
        items: [{
          id: 'cmp_badge_1',
          referenceNumber: 'CMP-BADGE-001',
          status: 'IN_PROGRESS',
          severity: 'HIGH',
          subject: 'Engine noise badge test',
          branchId: 'branch_main',
          displayTimeZone: 'Asia/Riyadh',
          ownerId: null,
          createdAt: '2026-06-20T00:00:00.000Z',
          updatedAt: '2026-06-20T00:00:00.000Z',
        }],
      });
    }
    return jsonResponse({});
  };
  const html = renderToStaticMarkup(
    await ComplaintsPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(html, /CMP-BADGE-001/);
  assert.match(html, /Engine noise badge test/);
  assert.match(html, /bg-status-error/);
  assert.match(html, /bg-brand/);
  assert.match(html, /Unassigned/);
  assert.match(html, /branch_main/);
  assert.match(html, /Jun 20, 2026/);
  assert.match(html, /Open case/);
  assert.doesNotMatch(html, /QueuePreviewState/);
});

test('complaints route renders empty state when backend returns no items', async () => {
  const fetchImpl: typeof fetch = async (input) => {
    if (String(input).includes('/complaints/search')) return jsonResponse({ items: [] });
    return jsonResponse({});
  };
  const html = renderToStaticMarkup(
    await ComplaintsPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(html, /No cases match these filters\./);
  assert.match(html, /role="status"/);
  assert.doesNotMatch(html, /CMP-BADGE-001/);
});

test('complaints route renders error state when backend denies queue access', async () => {
  const fetchImpl: typeof fetch = async () => new Response('', { status: 403 });
  const html = renderToStaticMarkup(
    await ComplaintsPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(html, /You do not have permission to view these cases\./);
  assert.match(html, /role="alert"/);
});

test('complaints route renders real rows through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).includes('/complaints/search')) {
      return jsonResponse({
        items: [{
          id: 'cmp_route_1',
          referenceNumber: 'CMP-ROUTE-001',
          status: 'SUBMITTED',
          severity: 'MEDIUM',
          subject: 'Route test complaint',
        branchId: 'branch_route',
        branchName: 'Route Branch',
        displayTimeZone: 'Asia/Riyadh',
        ownerId: 'usr_route',
          ownerName: 'Route Owner',
          createdAt: '2026-06-20T00:00:00.000Z',
          updatedAt: '2026-06-20T10:00:00.000Z',
        }],
      });
    }
    return jsonResponse({});
  };
  const html = renderToStaticMarkup(
    await ComplaintsPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const queueCall = calls.find((c) => String(c.input).includes('/complaints/search'));
  assert.ok(queueCall);
  assert.deepEqual(queueCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.doesNotMatch(String(queueCall.input), /role|actor|branchId/i);
  assert.match(html, /CMP-ROUTE-001/);
  assert.match(html, /Route test complaint/);
  assert.match(html, /Submitted|Open/);
  assert.match(html, /Medium/);
  assert.match(html, /Route Owner/);
  assert.match(html, /Route Branch/);
  assert.doesNotMatch(html, /usr_route/);
  assert.doesNotMatch(html, /branch_route/);
  assert.match(html, /Jun 20, 2026/);
  assert.match(html, /bg-status-warning/);
});

test('complaints route sends URL-backed queue filters to the scoped search API', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    return jsonResponse({
      items: [{
        id: 'cmp_filter_1',
        referenceNumber: 'CMP-FILTER-001',
        status: 'IN_PROGRESS',
        severity: 'HIGH',
        subject: 'Filtered queue complaint',
        branchId: 'branch_main',
        branchName: 'Main Branch',
        displayTimeZone: 'Asia/Riyadh',
        ownerId: null,
        ownerName: null,
        createdAt: '2026-06-20T00:00:00.000Z',
        updatedAt: '2026-06-20T10:00:00.000Z',
      }],
      limit: 10,
      offset: 10,
    });
  };

  const html = renderToStaticMarkup(
    await ComplaintsPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ branchId: 'branch_main', locale: 'en', page: '2', search: 'CMP-FILTER', severity: 'HIGH', sla: 'BREACHED', status: 'IN_PROGRESS' }),
    }),
  );

  assert.equal(String(calls[0]?.input), 'http://localhost:3000/complaints/search?limit=11&offset=10&branchId=branch_main&status=IN_PROGRESS&severity=HIGH&sla=BREACHED&referenceNumber=CMP-FILTER');
  assert.deepEqual(calls[0]?.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.match(html, /CMP-FILTER-001/);
  assert.match(html, /Page 2/);
  assert.match(html, /href="\/complaints\/cmp_filter_1\?locale=en"/);
  assert.match(html, /href="\/complaints\?locale=en&amp;page=1&amp;branchId=branch_main&amp;search=CMP-FILTER&amp;severity=HIGH&amp;sla=BREACHED&amp;status=IN_PROGRESS"/);
  assert.doesNotMatch(String(calls[0]?.input), /role|actor|workflow|owner/i);
});

// ---- (staff)/tasks/today route ----

test('employee today route renders real task buckets through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).endsWith('/tasks/today')) {
      return jsonResponse({
        completed: [taskFixture({ id: 'task_done', title: 'Customer call completed', status: 'DONE' })],
        dueToday: [taskFixture({ id: 'task_due', title: 'Prepare delivery checklist' })],
        overdue: [taskFixture({ id: 'task_late', title: 'Recover missed handover', dueAt: '2026-06-19T09:00:00.000Z' })],
        overduePromises: [taskFixture({
          id: 'task_promise',
          title: 'Call customer with finance answer',
          isCustomerPromise: true,
          links: [{ entityType: 'CASE', entityId: 'case_finance_1' }],
        })],
        assignedToMe: [taskFixture({ id: 'task_assigned', title: 'Confirm registration papers' })],
        waitingOnMe: [taskFixture({
          id: 'task_waiting',
          title: 'Approve discount exception',
          nextAction: { what: 'Approve exception', whoId: 'usr_staff', when: '2026-06-20T15:00:00.000Z' },
        })],
      });
    }
    if (String(input).endsWith('/staff/assignable')) {
      return jsonResponse({
        staff: [{
          userId: 'usr_layla',
          displayName: 'Layla Al-Farsi',
          displayNameAr: 'ليلى الفارسي',
          role: 'CR Manager',
          roleAr: 'مديرة علاقات العملاء',
          branchLabel: 'Main Branch',
          branchLabelAr: 'الفرع الرئيسي',
        }],
      });
    }
    if (String(input).includes('/tasks/related-records')) {
      const type = new URL(String(input)).searchParams.get('type');
      return jsonResponse({
        records: type === 'CUSTOMER'
          ? [{ recordType: 'CUSTOMER', recordId: 'customer_noor_1', label: 'Noor Customer', labelAr: 'عميل نور', context: '0501234567 - Main Branch', contextAr: '0501234567 - الفرع الرئيسي' }]
          : [],
      });
    }
    return jsonResponse({});
  };
  const html = renderToStaticMarkup(
    await EmployeeTodayPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const todayCall = calls.find((call) => String(call.input).endsWith('/tasks/today'));
  const staffCall = calls.find((call) => String(call.input).endsWith('/staff/assignable'));
  const relatedCalls = calls.filter((call) => String(call.input).includes('/tasks/related-records'));
  assert.ok(todayCall);
  assert.ok(staffCall);
  assert.equal(relatedCalls.length, 0);
  assert.deepEqual(todayCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.deepEqual(staffCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.doesNotMatch(String(todayCall.input), /role|actor|branchId/i);
  assert.doesNotMatch(String(staffCall.input), /role|actor|branchId/i);
  assert.match(html, /My tasks/);
  assert.match(html, /Use this when nobody needs to follow up\./);
  assert.match(html, /Choose who follows up, what they do, and when\./);
  assert.match(html, /Layla Al-Farsi - CR Manager - Main Branch/);
  assert.match(html, /Related to/);
  assert.ok(html.includes(employeeTodayText.en.recordPicker.loading));
  assert.doesNotMatch(html, /usr_layla/);
  assert.doesNotMatch(html, /customer_noor_1/);
  assert.match(html, /Late/);
  assert.match(html, /Due today/);
  assert.match(html, /Waiting for me/);
  assert.match(html, /Assigned to me/);
  assert.match(html, /Late promises/);
  assert.match(html, /Done recently/);
  assert.match(html, /Customer call completed/);
  assert.match(html, /DONE/);
  assert.match(html, /Prepare delivery checklist/);
  assert.match(html, /Recover missed handover/);
  assert.match(html, /Call customer with finance answer/);
  assert.match(html, /Customer promise/);
  assert.match(html, /Approve exception/);
  assert.match(html, /Case/);
  assert.doesNotMatch(html, /case_finance_1/);
});

test('employee today route renders empty and denied states safely', async () => {
  const emptyFetch: typeof fetch = async () => jsonResponse(employeeTodayEmpty());
  const empty = renderToStaticMarkup(
    await EmployeeTodayPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: emptyFetch,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );
  const denied = renderToStaticMarkup(
    await EmployeeTodayPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => new Response('', { status: 403 }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(empty, /No tasks need your attention right now\./);
  assert.match(empty, /role="status"/);
  assert.match(denied, /You do not have permission to view or change these tasks\./);
  assert.match(denied, /role="alert"/);
});

test('employee today route keeps Arabic RTL labels', async () => {
  const html = renderToStaticMarkup(
    await EmployeeTodayPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async (input) => String(input).endsWith('/tasks/today')
        ? jsonResponse({ ...employeeTodayEmpty(), dueToday: [taskFixture({ id: 'task_ar', title: 'مراجعة حالة العميل' })] })
        : new Response('', { status: 503 }),
      searchParams: Promise.resolve({ locale: 'ar' }),
    }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(employeeTodayText.ar.title));
  assert.ok(html.includes(employeeTodayText.ar.fields.assignee));
  assert.ok(html.includes(employeeTodayText.ar.fields.relatedTo));
  assert.ok(html.includes(employeeTodayText.ar.help.waiting));
  assert.ok(html.includes(employeeTodayText.ar.recordPicker.loading));
  assert.ok(html.includes(employeeTodayText.ar.staffPicker.error));
  assert.match(html, /٢٠.*٠٦.*٢٠٢٦/);
  assert.doesNotMatch(html, />2026-06-20T|>2026-06-20 12:00/);
});

// ---- (staff)/tasks/sent route ----

test('sent tasks route renders sent task status comments and nudge controls', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    const url = String(input);
    if (url.endsWith('/tasks/sent-by-me')) {
      return jsonResponse({ tasks: [taskFixture({ id: 'task_sent', title: 'Send finance update', status: 'WAITING' })] });
    }
    if (url.endsWith('/tasks/task_sent/comments')) {
      return jsonResponse({ comments: [{ id: 'comment_1', taskId: 'task_sent', authorId: 'usr_assignee', authorName: 'Assignee User', body: 'Waiting for bank answer.', createdAt: '2026-06-20T10:00:00.000Z' }] });
    }
    return jsonResponse({});
  };
  const html = renderToStaticMarkup(
    await SentTasksPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const sentCall = calls.find((call) => String(call.input).endsWith('/tasks/sent-by-me'));
  assert.ok(sentCall);
  assert.deepEqual(sentCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.doesNotMatch(String(sentCall.input), /ownerId|branchId/i);
  assert.match(html, /Sent Tasks/);
  assert.match(html, /Send finance update/);
  assert.match(html, /WAITING/);
  assert.match(html, /Waiting for bank answer\./);
  assert.match(html, /Add comment/);
  assert.match(html, /Remind/);
});

test('sent tasks route renders empty denied and Arabic states safely', async () => {
  const empty = renderToStaticMarkup(
    await SentTasksPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async (input) => String(input).endsWith('/tasks/sent-by-me') ? jsonResponse({ tasks: [] }) : jsonResponse({ comments: [] }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );
  const denied = renderToStaticMarkup(
    await SentTasksPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => new Response('', { status: 403 }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );
  const arabic = renderToStaticMarkup(
    await SentTasksPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async (input) => String(input).endsWith('/tasks/sent-by-me') ? jsonResponse({ tasks: [] }) : jsonResponse({ comments: [] }),
      searchParams: Promise.resolve({ locale: 'ar' }),
    }),
  );

  assert.match(empty, /No sent tasks are waiting on colleagues\./);
  assert.match(empty, /role="status"/);
  assert.match(denied, /Sent tasks could not be loaded\. Sign in and try again\./);
  assert.match(denied, /role="alert"/);
  assert.match(arabic, /dir="rtl"/);
  assert.ok(arabic.includes(sentTasksText.ar.title));
});

// ---- (staff)/tasks/promises route ----

test('promises route renders server-scoped promise KPIs and labels through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).endsWith('/tasks/promises')) {
      return jsonResponse({
        openPromiseCount: 2,
        overduePromiseCount: 1,
        keptOnTimePercent: 50,
        promises: [
          taskFixture({
            id: 'promise_delivery',
            title: 'Promise customer delivery date',
            isCustomerPromise: true,
            customerLabel: 'Noor Customer',
            dealLabel: 'June Delivery',
            links: [{ entityType: 'DEAL', entityId: 'deal_delivery_1' }],
          }),
        ],
      });
    }
    return jsonResponse({});
  };
  const html = renderToStaticMarkup(
    await PromisesPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const promisesCall = calls.find((call) => String(call.input).endsWith('/tasks/promises'));
  assert.ok(promisesCall);
  assert.deepEqual(promisesCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.doesNotMatch(String(promisesCall.input), /role|actor|workflow|branchId|owner|token|credential/i);
  assert.match(html, /Promises/);
  assert.match(html, /Open promises/);
  assert.match(html, /Overdue promises/);
  assert.match(html, /Kept on time/);
  assert.match(html, /Promise customer delivery date/);
  assert.match(html, /Noor Customer/);
  assert.match(html, /June Delivery/);
  assert.match(html, /Deal/);
  assert.doesNotMatch(html, /deal_delivery_1/);
});

test('promises route renders empty and denied states safely', async () => {
  const empty = renderToStaticMarkup(
    await PromisesPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => jsonResponse({ openPromiseCount: 0, overduePromiseCount: 0, keptOnTimePercent: 0, promises: [] }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );
  const denied = renderToStaticMarkup(
    await PromisesPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => new Response('', { status: 403 }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(empty, /No customer promises are visible right now\./);
  assert.match(empty, /role="status"/);
  assert.match(denied, /You do not have permission to view or change these promises\./);
  assert.match(denied, /role="alert"/);
});

// ---- (staff)/tasks/manager route ----

test('manager control room route renders rollup sections through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).endsWith('/tasks/manager-rollup')) {
      return jsonResponse({
        overdueByEmployee: [{ assigneeId: 'usr_late', count: 2 }],
        dueToday: [taskFixture({ id: 'task_due_manager', title: 'Release delivery gate' })],
        overduePromises: [taskFixture({ id: 'task_promise_manager', title: 'Confirm customer refund date', isCustomerPromise: true })],
        stuck: [taskFixture({ id: 'task_stuck_manager', title: 'Move blocked registration', stuckReasons: ['NEXT_ACTION_OVERDUE', 'NO_MOVEMENT'] })],
        workloadByAssignee: [{ assigneeId: 'usr_busy', count: 4 }],
        escalated: [taskFixture({ id: 'task_escalated_manager', title: 'Escalate missed handover' })],
        promiseKpi: { openPromiseCount: 3, overduePromiseCount: 1 },
      });
    }
    return jsonResponse({});
  };
  const html = renderToStaticMarkup(
    await ManagerControlRoomPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const rollupCall = calls.find((call) => String(call.input).endsWith('/tasks/manager-rollup'));
  assert.ok(rollupCall);
  assert.deepEqual(rollupCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.doesNotMatch(String(rollupCall.input), /role|actor|workflow|branchId|owner|token|credential/i);
  assert.match(html, /Manager Control Room/);
  assert.match(html, /Overdue by employee/);
  assert.match(html, /Due today/);
  assert.match(html, /Stuck tasks/);
  assert.match(html, /Workload by assignee/);
  assert.match(html, /Escalated tasks/);
  assert.match(html, /Overdue promises/);
  assert.match(html, /Promise KPI/);
  assert.match(html, /From staff session/);
  assert.match(html, /Release delivery gate/);
  assert.match(html, /Confirm customer refund date/);
  assert.match(html, /Customer promise/);
  assert.match(html, /Next action overdue, No movement/);
  assert.match(html, /Open promises/);
});

test('manager control room route renders empty and denied states safely', async () => {
  const empty = renderToStaticMarkup(
    await ManagerControlRoomPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => jsonResponse(managerRollupEmpty()),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );
  const denied = renderToStaticMarkup(
    await ManagerControlRoomPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => new Response('', { status: 403 }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(empty, /No manager rollup items are active right now\./);
  assert.match(empty, /role="status"/);
  assert.match(denied, /You do not have permission to view the manager control room\./);
  assert.match(denied, /role="alert"/);
});

test('manager control room route keeps Arabic RTL labels', async () => {
  const html = renderToStaticMarkup(
    await ManagerControlRoomPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => jsonResponse(managerRollupEmpty()),
      searchParams: Promise.resolve({ locale: 'ar' }),
    }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(managerControlRoomText.ar.title));
  assert.ok(html.includes(managerControlRoomText.ar.states.empty));
});

// ---- (staff)/deals/handoff route ----

test('deal handoff board route renders scoped deal data through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).endsWith('/deals/handoff-board')) {
      const action = { id: 'audit_deal_stuck', action: 'deal_stage_advanced', actor: { id: 'manager_1', name: 'Manager' }, createdAt: '2026-06-20T09:30:00.000Z', updateNote: 'Customer confirmed finance handoff.' };
      const blocked = dealFixture({ id: 'deal_stuck', title: 'Unblock finance approval', blocker: 'Missing bank approval', delayAgeMinutes: 120, lastAction: action, history: [action] });
      const delivery = dealFixture({ id: 'deal_delivery', title: 'Prepare customer handoff', stage: 'DELIVERY', currentHolderId: 'usr_delivery', delayAgeMinutes: 0 });
      return jsonResponse({
        byStage: [
          { stage: 'BOOKING', count: 1, deals: [blocked] },
          { stage: 'DELIVERY', count: 1, deals: [delivery] },
        ],
        stuck: [blocked],
        currentHolder: [{ currentHolderId: 'usr_sales', currentHolderName: 'Sales Holder', count: 1 }, { currentHolderId: 'usr_delivery', currentHolderName: 'Delivery Holder', count: 1 }],
      });
    }
    if (String(input).endsWith('/staff/assignable')) {
      return jsonResponse({
        staff: [{
          userId: 'usr_delivery',
          displayName: 'Delivery Holder',
          displayNameAr: 'مسؤول التسليم',
          role: 'Delivery',
          roleAr: 'التسليم',
          branchLabel: 'Main Branch',
          branchLabelAr: 'الفرع الرئيسي',
        }],
      });
    }
    return jsonResponse({});
  };
  const html = renderToStaticMarkup(
    await DealHandoffPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const handoffCall = calls.find((call) => String(call.input).endsWith('/deals/handoff-board'));
  const staffCall = calls.find((call) => String(call.input).endsWith('/staff/assignable'));
  assert.ok(handoffCall);
  assert.ok(staffCall);
  assert.deepEqual(handoffCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.deepEqual(staffCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.doesNotMatch(String(handoffCall.input), /role|actor|workflow|branchId|owner|token|credential/i);
  assert.doesNotMatch(String(staffCall.input), /role|actor|workflow|branchId|owner|token|credential/i);
  assert.match(html, /Deal handoff/);
  assert.match(html, /By stage/);
  assert.match(html, /Needs help/);
  assert.match(html, /Current owner/);
  assert.match(html, /Unblock finance approval/);
  assert.match(html, /Prepare customer handoff/);
  assert.match(html, /Delivery Holder - Delivery - Main Branch/);
  assert.match(html, /Missing bank approval/);
  assert.match(html, /Last action/);
  assert.match(html, /Customer confirmed finance handoff/);
  assert.match(html, /120 min/);
  assert.doesNotMatch(html, /120m|>2026-06-20T/);
});

test('deal handoff board route renders empty and denied states safely', async () => {
  const empty = renderToStaticMarkup(
    await DealHandoffPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => jsonResponse(dealHandoffEmpty()),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );
  const denied = renderToStaticMarkup(
    await DealHandoffPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => new Response('', { status: 403 }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(empty, /No active deals are waiting here\./);
  assert.match(empty, /role="status"/);
  assert.match(denied, /You do not have permission to view or change deal handoffs\./);
  assert.match(denied, /role="alert"/);
});

test('deal handoff board route keeps Arabic RTL labels', async () => {
  const html = renderToStaticMarkup(
    await DealHandoffPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async (input) => String(input).endsWith('/deals/handoff-board')
        ? jsonResponse({ ...dealHandoffEmpty(), byStage: [{ stage: 'BOOKING', count: 1, deals: [dealFixture({ id: 'deal_ar', title: 'متابعة التسليم', delayAgeMinutes: 120 })] }], currentHolder: [{ currentHolderId: 'usr_sales', currentHolderName: 'Sales Holder', count: 1 }] })
        : jsonResponse({ staff: [], branches: [], categories: [], severities: [] }),
      searchParams: Promise.resolve({ locale: 'ar' }),
    }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(dealHandoffText.ar.title));
  assert.ok(html.includes(dealHandoffText.ar.actions.advance));
  assert.match(html, /دقيقة/);
  assert.doesNotMatch(html, /120m|>2026-06-20T/);
});

// ---- (staff)/cases/confidential/[caseId] route ----

test('confidential case route renders actor-scoped restricted notes through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    if (String(input).endsWith('/assignments/options')) return jsonResponse({
      users: [{ id: 'usr_hr', nameEn: 'HR Owner', nameAr: 'HR Owner', branchId: 'branch_main', departmentId: 'dept_hr', roleCode: 'CR_MANAGER' }],
      departments: [{ id: 'dept_hr', nameEn: 'Human Resources', nameAr: 'Human Resources', branchId: 'branch_main' }],
    });
    return jsonResponse(confidentialCaseFixture());
  };
  const html = renderToStaticMarkup(
    await ConfidentialCasePage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      params: Promise.resolve({ caseId: 'case_hr_1' }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const caseCall = calls.find((call) => String(call.input).endsWith('/cases/case_hr_1/confidential-timeline'));
  const assignmentCall = calls.find((call) => String(call.input).endsWith('/assignments/options'));
  assert.ok(caseCall);
  assert.ok(assignmentCall);
  assert.deepEqual(caseCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.deepEqual(assignmentCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.doesNotMatch(String(caseCall.input), /role|actor|workflow|branchId|owner|participant|token|credential/i);
  assert.match(html, /Confidential case timeline/);
  assert.match(html, /Employee grievance/);
  assert.match(html, /HR review/);
  assert.match(html, /Workplace grievance/);
  assert.match(html, /Main Branch/);
  assert.match(html, /HR Owner/);
  assert.match(html, /Private HR note/);
  assert.match(html, /Case Created/);
  assert.match(html, /Assignment and forwarding/);
  assert.match(html, /Choose a user, a department, or both/);
  assert.doesNotMatch(html, /branch_main/);
});

test('confidential case route renders denied and no-note states without private notes', async () => {
  const denied = renderToStaticMarkup(
    await ConfidentialCasePage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => new Response('', { status: 403 }),
      params: Promise.resolve({ caseId: 'case_hr_1' }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );
  const empty = renderToStaticMarkup(
    await ConfidentialCasePage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => jsonResponse(confidentialCaseFixture({ restrictedNotes: [] })),
      params: Promise.resolve({ caseId: 'case_hr_1' }),
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(denied, /Confidential case timeline could not be loaded/);
  assert.match(denied, /role="alert"/);
  assert.doesNotMatch(denied, /Private HR note/);
  assert.match(empty, /No restricted notes are available for this actor\./);
  assert.match(empty, /role="status"/);
});

test('confidential case route keeps Arabic RTL labels', async () => {
  const html = renderToStaticMarkup(
    await ConfidentialCasePage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl: async () => jsonResponse(confidentialCaseFixture({ restrictedNotes: [] })),
      params: Promise.resolve({ caseId: 'case_hr_1' }),
      searchParams: Promise.resolve({ locale: 'ar' }),
    }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(confidentialCaseText.ar.title));
  assert.ok(html.includes(confidentialCaseText.ar.states.empty));
});

// ---- (staff)/dashboard route ----

test('dashboard route renders English unavailable state without fake cards', async () => {
  const html = renderToStaticMarkup(
    await DashboardPage({ cookieHeader: '', searchParams: Promise.resolve({ locale: 'en' }) }),
  );

  assert.match(html, /Work overview/);
  assert.match(html, /Work overview could not be loaded\. Refresh the page or sign in again\./);
  assert.match(html, /role="alert"/);
  assert.doesNotMatch(html, /Open cases|Due soon|Late cases|Closed cases|Average days/);
});

test('dashboard route renders Arabic RTL unavailable state', async () => {
  const html = renderToStaticMarkup(
    await DashboardPage({ cookieHeader: '', searchParams: Promise.resolve({ locale: 'ar' }) }),
  );

  assert.match(html, /dir="rtl"/);
  assert.ok(html.includes(staffShellText.ar.dashboard.states.error));
  assert.ok(!html.includes(staffShellText.ar.dashboard.cards.open[0]));
  assert.ok(!html.includes(staffShellText.ar.dashboard.cards.averageTat[0]));
});

test('dashboard route renders real metric values through the session cookie', async () => {
  const calls: Array<{ input: string | URL | Request; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ input, init });
    return jsonResponse({
      summary: {
        openComplaints: 42,
        overdueComplaints: 7,
        slaWarningComplaints: 9,
        closedComplaints: 30,
        averageTatHours: 36,
      },
    });
  };
  const html = renderToStaticMarkup(
    await DashboardPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  const dashboardCall = calls.find((call) => String(call.input).endsWith('/reports/dashboard'));
  assert.ok(dashboardCall);
  assert.deepEqual(dashboardCall.init?.headers, { Accept: 'application/json', cookie: 'cms_staff_session=raw-session' });
  assert.doesNotMatch(String(dashboardCall.input), /role|actor|branchId/i);
  assert.match(html, />42</);
  assert.match(html, />7 complaints</);
  assert.match(html, />9 complaints</);
  assert.match(html, />30</);
  assert.match(html, />1.5</);
});

test('dashboard route renders empty zero state from all-zero metrics', async () => {
  const fetchImpl: typeof fetch = async (input) => {
    const path = String(input);
    if (path.endsWith('/auth/me')) return jsonResponse({ user: principal() });
    if (path.endsWith('/tasks/today')) return jsonResponse({ completed: [], dueToday: [], overdue: [], overduePromises: [], assignedToMe: [], waitingOnMe: [] });
    if (path.includes('/notifications')) return jsonResponse({ items: [] });
    return jsonResponse({ summary: { openComplaints: 0, overdueComplaints: 0, slaWarningComplaints: 0, closedComplaints: 0, averageTatHours: 0 } });
  };
  const html = renderToStaticMarkup(
    await DashboardPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(html, /No work is waiting right now\./);
  assert.match(html, /role="status"/);
  assert.ok((html.match(/>0</g)?.length ?? 0) >= 4);
});

test('dashboard route renders error state when backend denies summary access', async () => {
  const fetchImpl: typeof fetch = async () => new Response('', { status: 403 });
  const html = renderToStaticMarkup(
    await DashboardPage({
      cookieHeader: 'cms_staff_session=raw-session',
      fetchImpl,
      searchParams: Promise.resolve({ locale: 'en' }),
    }),
  );

  assert.match(html, /Work overview could not be loaded\. Refresh the page or sign in again\./);
  assert.match(html, /role="alert"/);
});

test('dashboard summary component source has no preview state or private data paths', () => {
  const source = readFileSync('apps/web/src/components/dashboard-summary/index.tsx', 'utf8');

  assert.doesNotMatch(source, /QueuePreviewState|PreviewState/);
  assert.doesNotMatch(source, /[\w.-]+@[\w.-]+/);
  assert.doesNotMatch(source, /password|otp|token|secret|credentials|document\.cookie|localStorage|sessionStorage|fetch\(/i);
});

 test('supplementary complaint facts never render a second workflow form', () => {
  const html = renderToStaticMarkup(React.createElement(ComplaintDetailWorkspace, { detail: complaintDetailViewFixture({ allowedActions: ['APPROVE_AND_ROUTE'] }) as never, locale: 'en', initialTab: 'details', supplemental: true }));
  assert.doesNotMatch(html, /workflow-targetBranchId|workflow-reason|aria-label="Workflow action"/);
  assert.match(html, /Related complaints/);
 });
