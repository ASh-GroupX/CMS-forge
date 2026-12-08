import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import { ComplaintNoteForm } from '../../src/components/complaint-workspace/complaint-note-form';
import { TicketNoteForm } from '../../src/app/(staff)/internal-tickets/[id]/ticket-note-form';
import { WorkingNotesList } from '../../src/components/complaint-workspace/working-notes';
import { NotificationCenter } from '../../src/components/notification-center';
import type { StaffComplaintComment } from '../../src/lib/staff-complaint-comments-api';

export function WorkingNoteFixture({ locale = 'en', comments = [], internal = false }: { locale?: 'en' | 'ar'; comments?: StaffComplaintComment[]; internal?: boolean }) {
  return <main dir={locale === 'ar' ? 'rtl' : 'ltr'} className="mx-auto max-w-3xl space-y-6 p-4">
    <h1 className="text-xl font-bold">{locale === 'ar' ? 'ملاحظات العمل' : 'Working Notes'}</h1>
    <section className="flex min-h-96 flex-col rounded-xl border border-line-subtle bg-surface p-4">
      <div className="min-h-56 flex-1"><WorkingNotesList complaintId="ticket" comments={comments} timeline={[]} locale={locale} /></div>
      {internal ? <TicketNoteForm ticketId="ticket" locale={locale} /> : <ComplaintNoteForm complaintId="ticket" locale={locale} />}
    </section>
    <NotificationCenter locale={locale} items={comments.length ? [{ id: 'mention', status: 'QUEUED', templateCode: internal ? 'internal_ticket.mention' : 'collaboration.complaint.mention', readAt: null, queuedAt: '2026-12-03T09:00:00Z', payload: { title: 'Ticket subject', referenceNumber: internal ? 'TKT-1' : 'CMP-1', href: internal ? '/internal-tickets/ticket' : '/complaints/ticket?tab=communication' } }] : []} />
    <Toaster />
  </main>;
}

if (typeof document !== 'undefined') {
  const data = JSON.parse(document.getElementById('fixture-data')!.textContent!);
  hydrateRoot(document.getElementById('root')!, <WorkingNoteFixture {...data} />);
}
