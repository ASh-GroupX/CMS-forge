import React from 'react';
import { getStaffSessionPrincipal } from '../../../../lib/staff-session-api';
import { internalTicketsAdminTabs } from '../../../../lib/admin-tab-access';
import { InternalTicketsAdminView } from './internal-tickets-admin-view';

export const dynamic = 'force-dynamic';

export default async function InternalTicketsAdminPage() {
  const principal = await getStaffSessionPrincipal().catch(() => null);
  return <InternalTicketsAdminView tabs={internalTicketsAdminTabs(principal)} />;
}
