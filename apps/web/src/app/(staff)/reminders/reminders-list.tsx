'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlarmClock, CheckCircle2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { completeReminderAction, cancelReminderAction } from '../../../lib/staff-reminder-actions';
import type { StaffReminder } from '../../../lib/staff-reminders-api';
import { remindersText } from '../../../i18n/staff-reminders';
import type { Locale } from '../../../i18n/staff-shell';

export function RemindersList({ due, upcoming, locale }: { due: StaffReminder[]; upcoming: StaffReminder[]; locale: Locale }) {
  const copy = remindersText[locale];
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  const formatter = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-JO' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Amman' });

  const act = (reminderId: string, action: 'done' | 'cancel') => {
    setBusyId(reminderId);
    startTransition(async () => {
      const result = action === 'done' ? await completeReminderAction(reminderId) : await cancelReminderAction(reminderId);
      setBusyId(null);
      if (result.ok) {
        toast.success(action === 'done' ? copy.doneToast : copy.removedToast);
        router.refresh();
      } else {
        toast.error(copy.actionFailed);
      }
    });
  };

  const renderItem = (reminder: StaffReminder, isDue: boolean) => {
    const busy = pending && busyId === reminder.id;
    const reference = reminder.ticket.referenceNumber ?? reminder.ticket.id;
    return (
      <li key={reminder.id} className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${isDue ? 'border-brand/40 bg-brand/5' : 'border-line-subtle bg-surface'}`}>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {isDue && <span className="rounded-md bg-brand px-2 py-0.5 text-xs font-bold text-white">{copy.dueBadge}</span>}
            <span className="font-mono text-xs text-content-muted">{reference}</span>
          </div>
          <Link href={`/internal-tickets/${encodeURIComponent(reminder.ticket.id)}?locale=${locale}`} className="block truncate text-sm font-bold text-content-strong hover:text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            {reminder.ticket.title}
          </Link>
          {reminder.note && <p className="whitespace-pre-wrap break-words text-sm text-content-strong">{reminder.note}</p>}
          <p className="text-xs text-content-muted">
            {copy.remindOn}: <time dateTime={reminder.remindAt}>{formatter.format(new Date(reminder.remindAt))}</time>
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" disabled={busy} onClick={() => act(reminder.id, 'done')} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <CheckCircle2 className="size-4" aria-hidden="true" />{copy.done}
          </button>
          <button type="button" disabled={busy} onClick={() => act(reminder.id, 'cancel')} aria-label={`${copy.remove}: ${reminder.ticket.title}`} className="inline-flex items-center gap-1.5 rounded-lg border border-line-subtle px-3 py-2 text-sm font-semibold text-content-strong hover:bg-surface-canvas disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <Trash2 className="size-4" aria-hidden="true" />{copy.remove}
          </button>
        </div>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="reminders-due" className="flex flex-col gap-3">
        <h2 id="reminders-due" className="flex items-center gap-2 text-lg font-bold text-content-strong">
          <AlarmClock className="size-5 text-brand" aria-hidden="true" />
          {copy.dueTitle}
          <span className="rounded-md bg-surface-raised px-2 py-0.5 text-xs tabular-nums text-content-muted">{due.length}</span>
        </h2>
        {due.length === 0 ? <p className="text-sm text-content-muted">{copy.noneDue}</p> : <ul className="flex flex-col gap-3">{due.map((reminder) => renderItem(reminder, true))}</ul>}
      </section>

      <section aria-labelledby="reminders-upcoming" className="flex flex-col gap-3">
        <h2 id="reminders-upcoming" className="text-lg font-bold text-content-strong">
          {copy.upcomingTitle}
          <span className="ms-2 rounded-md bg-surface-raised px-2 py-0.5 text-xs tabular-nums text-content-muted">{upcoming.length}</span>
        </h2>
        {upcoming.length === 0 ? <p className="text-sm text-content-muted">{copy.noneUpcoming}</p> : <ul className="flex flex-col gap-3">{upcoming.map((reminder) => renderItem(reminder, false))}</ul>}
      </section>
    </div>
  );
}
