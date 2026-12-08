import React from 'react';
import { AdminHub } from './index';
import type { Locale } from '../../i18n/staff-shell';
import { adminHubWorkspaces } from '../../lib/admin-hub-catalog';
import { getStaffSessionState, type StaffSessionOptions } from '../../lib/staff-session-api';

// Server component: resolves the session on the server, then picks which hub state to render.
export async function AdminHubContent({ locale, ...options }: StaffSessionOptions & { locale: Locale }) {
  const state = await getStaffSessionState(options);
  if (state.status === 'unavailable') return <AdminHub locale={locale} retryHref={`/admin?locale=${locale}`} unavailable workspaces={[]} />;
  return <AdminHub locale={locale} workspaces={state.status === 'signed-in' ? adminHubWorkspaces(state.principal) : []} />;
}
