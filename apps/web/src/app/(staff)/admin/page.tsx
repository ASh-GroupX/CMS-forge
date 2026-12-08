import React from 'react';
import { AdminHub } from '../../../components/admin-hub';
import { resolveLocale } from '../../../i18n/staff-shell';
import { adminHubWorkspaces } from '../../../lib/admin-hub-catalog';
import { getStaffSessionPrincipal } from '../../../lib/staff-session-api';

type SearchParams = { locale?: string | string[] };

export default async function AdminPage({ searchParams, cookieHeader, fetchImpl }: {
  cookieHeader?: string;
  fetchImpl?: typeof fetch;
  searchParams?: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const locale = resolveLocale(Array.isArray(params?.locale) ? params.locale[0] : params?.locale);
  const principal = await getStaffSessionPrincipal({ ...(cookieHeader === undefined ? {} : { cookieHeader }), ...(fetchImpl ? { fetchImpl } : {}) });
  return <AdminHub locale={locale} workspaces={adminHubWorkspaces(principal)} />;
}
