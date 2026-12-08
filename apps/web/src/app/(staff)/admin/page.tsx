import React, { Suspense } from 'react';
import { AdminHubContent } from '../../../components/admin-hub/content';
import { AdminHubSkeleton } from '../../../components/admin-hub/skeleton';
import { resolveLocale } from '../../../i18n/staff-shell';

type SearchParams = { locale?: string | string[] };

export default async function AdminPage({ searchParams, cookieHeader, fetchImpl }: {
  cookieHeader?: string;
  fetchImpl?: typeof fetch;
  searchParams?: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const locale = resolveLocale(Array.isArray(params?.locale) ? params.locale[0] : params?.locale);
  return <Suspense fallback={<AdminHubSkeleton locale={locale} />}>
    <AdminHubContent locale={locale} {...(cookieHeader === undefined ? {} : { cookieHeader })} {...(fetchImpl ? { fetchImpl } : {})} />
  </Suspense>;
}
