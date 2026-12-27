import React from 'react';
import { headers } from 'next/headers';
import { remindersText } from '../../../i18n/staff-reminders';
import { resolveLocale } from '../../../i18n/staff-shell';

export default async function RemindersLoading() {
  const requestHeaders = await headers();
  const copy = remindersText[resolveLocale(requestHeaders.get('x-cms-locale') ?? undefined)];
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-surface-raised" />
      <div className="h-24 w-full animate-pulse rounded-xl bg-surface-raised" />
      <div className="h-24 w-full animate-pulse rounded-xl bg-surface-raised" />
      <span className="sr-only">{copy.loading}</span>
    </div>
  );
}
