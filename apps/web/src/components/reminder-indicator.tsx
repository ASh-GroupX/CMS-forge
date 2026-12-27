'use client';

import React, { useEffect, useState } from 'react';
import { AlarmClock } from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { remindersText } from '../i18n/staff-reminders';
import type { Locale } from '../i18n/staff-shell';

/** Top-bar shortcut to the Reminders page. Shows how many reminders are due now. */
export function ReminderIndicator({ locale }: { locale: Locale }) {
  const copy = remindersText[locale];
  const [due, setDue] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    let request: AbortController | null = null;
    const refresh = async () => {
      if (document.hidden || request) return;
      const controller = new AbortController();
      request = controller;
      const timeout = window.setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch('/api/internal-tickets/reminders/mine', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Reminders unavailable');
        const body = (await response.json()) as { dueCount?: unknown };
        if (typeof body.dueCount !== 'number') throw new Error('Invalid reminders');
        if (!disposed) { setDue(body.dueCount); setFailed(false); }
      } catch {
        if (!disposed) setFailed(true);
      } finally {
        window.clearTimeout(timeout);
        request = null;
      }
    };
    void refresh();
    const interval = window.setInterval(() => void refresh(), 60000);
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      disposed = true;
      request?.abort();
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  const hasDue = due !== null && due > 0;
  const count = due === null ? '' : due >= 100 ? '99+' : new Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en').format(due);
  const label = failed ? copy.indicatorLabel : due === null ? copy.indicatorLabel : `${copy.indicatorLabel}: ${count} ${copy.indicatorDue}`;

  return (
    <Button asChild variant={hasDue ? 'outline' : 'ghost'}
      className={`relative h-12 min-w-12 shrink-0 gap-2 rounded-xl px-3 [&_svg]:size-6 ${hasDue ? 'border-brand/40 bg-brand/10 text-brand shadow-sm ring-2 ring-brand/15 hover:bg-brand/15' : 'text-content-muted'}`}>
      <a aria-label={label} href={`/reminders?locale=${locale}`} title={label}>
        <AlarmClock aria-hidden="true" className="size-6 shrink-0" />
        {due !== null && hasDue && (
          <Badge aria-hidden="true" variant="default" className="absolute -end-1 -top-2 min-w-6 justify-center rounded-full bg-brand px-1.5 py-0.5 text-xs font-bold text-primary-foreground ring-2 ring-surface">{count}</Badge>
        )}
      </a>
    </Button>
  );
}
