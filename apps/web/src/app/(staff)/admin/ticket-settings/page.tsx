import React from 'react';
import { getStaffSessionPrincipal } from '../../../../lib/staff-session-api';
import { ticketSettingsTabs } from '../../../../lib/admin-tab-access';
import { TicketSettingsView } from './ticket-settings-view';

export const dynamic = 'force-dynamic';

export default async function TicketSettingsPage() {
  const principal = await getStaffSessionPrincipal().catch(() => null);
  return <TicketSettingsView tabs={ticketSettingsTabs(principal)} />;
}
