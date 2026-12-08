import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { AdminHub } from '../../src/components/admin-hub';
import { adminHubWorkspaces } from '../../src/lib/admin-hub-catalog';
import type { StaffSessionPrincipal } from '../../src/lib/staff-session-api';

export function AdminHubFixture({ locale = 'en', restricted = false }: { locale?: 'en' | 'ar'; restricted?: boolean }) {
  const principal: StaffSessionPrincipal = {
    sessionId: 'fixture', userId: 'fixture-admin', email: null, nameEn: 'Admin', nameAr: 'الإدارة',
    roleCode: restricted ? 'CUSTOM' : 'ADMIN', permissions: restricted ? ['TICKET_SETTINGS_MANAGE'] : ['INTEGRATIONS_MANAGE'],
    allowedNavKeys: restricted ? ['admin', 'admin:ticket-settings'] : [],
    branchId: null, branchName: null, branchNameAr: null, branchTimezone: null,
  };
  return <main className="mx-auto max-w-6xl p-4 md:p-8"><AdminHub locale={locale} workspaces={adminHubWorkspaces(principal)} /></main>;
}

if (typeof document !== 'undefined') hydrateRoot(document.getElementById('root')!, <AdminHubFixture locale={document.documentElement.lang === 'ar' ? 'ar' : 'en'} restricted={document.getElementById('root')!.dataset.restricted === 'true'} />);
