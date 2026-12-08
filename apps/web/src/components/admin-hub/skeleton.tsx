import React from 'react';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Skeleton } from '../ui/skeleton';
import { adminHubText } from '../../i18n/staff-admin-hub';
import type { Locale } from '../../i18n/staff-shell';

// Shown while the hub checks the staff session; scoped to this page only (not child routes).
export function AdminHubSkeleton({ locale }: { locale: Locale }) {
  return <section aria-busy="true" aria-label={adminHubText[locale].loading} className="grid gap-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
    <div className="grid gap-3 border-b border-line-subtle pb-6"><Skeleton className="h-4 w-32" /><Skeleton className="h-8 w-64" /><Skeleton className="h-4 w-96 max-w-full" /></div>
    {[0, 1].map((group) => <div className="grid gap-4" key={group}>
      <Skeleton className="h-6 w-56" />
      <div className="grid gap-3 md:grid-cols-2">{[0, 1].map((card) => <Card className="border-line-subtle bg-surface shadow-none" key={card}><CardHeader className="gap-2 p-5"><Skeleton className="h-5 w-40" /><Skeleton className="h-4 w-full" /></CardHeader><CardContent className="p-5 pt-0"><Skeleton className="h-8 w-28" /></CardContent></Card>)}</div>
    </div>)}
  </section>;
}
