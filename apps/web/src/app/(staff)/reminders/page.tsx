import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { AlarmClock } from 'lucide-react';
import { remindersText } from '../../../i18n/staff-reminders';
import { resolveLocale } from '../../../i18n/staff-shell';
import { getStaffReminders } from '../../../lib/staff-reminders-api';
import { RemindersList } from './reminders-list';

export default async function RemindersPage({ searchParams }: { searchParams?: Promise<{ locale?: string }> }) {
  const query = await searchParams;
  const requestHeaders = await headers();
  const locale = resolveLocale(query?.locale ?? requestHeaders.get('x-cms-locale') ?? undefined);
  const copy = remindersText[locale];
  const data = await getStaffReminders();

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="flex items-center gap-2 text-2xl font-black text-content-strong">
          <AlarmClock className="size-6 text-brand" aria-hidden="true" />
          {copy.pageTitle}
        </h1>
        <p className="text-sm text-content-muted">{copy.pageSubtitle}</p>
      </header>

      {data === null ? (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-status-danger/30 bg-surface p-4">
          <p className="text-sm font-semibold text-content-strong">{copy.loadFailed}</p>
          <Link href={`/reminders?locale=${locale}`} className="rounded-lg border border-line-subtle px-3 py-2 text-sm font-semibold hover:bg-surface-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            {copy.retry}
          </Link>
        </div>
      ) : data.due.length + data.upcoming.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line-subtle bg-surface p-10 text-center">
          <AlarmClock className="size-10 text-content-muted" aria-hidden="true" />
          <h2 className="text-lg font-bold text-content-strong">{copy.emptyTitle}</h2>
          <p className="max-w-sm text-sm text-content-muted">{copy.emptyBody}</p>
        </div>
      ) : (
        <RemindersList due={data.due} upcoming={data.upcoming} locale={locale} />
      )}
    </div>
  );
}
