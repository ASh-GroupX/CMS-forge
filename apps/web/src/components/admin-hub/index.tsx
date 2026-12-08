'use client';

import React, { useState } from 'react';
import { AlertTriangle, ArrowUpRight, Building2, Cable, Search, Settings2, Ticket, UsersRound } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { adminHubText } from '../../i18n/staff-admin-hub';
import type { Locale } from '../../i18n/staff-shell';
import { ADMIN_GROUPS, type AdminGroupKey, type AdminHubWorkspace } from '../../lib/admin-hub-catalog';

const icons = { access: UsersRound, tickets: Ticket, organization: Building2, system: Cable, crm: Settings2 };

export function AdminHub({ locale, workspaces, unavailable = false, retryHref }: {
  locale: Locale;
  workspaces: AdminHubWorkspace[];
  unavailable?: boolean;
  retryHref?: string;
}) {
  const t = adminHubText[locale];
  const [query, setQuery] = useState('');
  const normalized = query.trim().normalize('NFKC').toLocaleLowerCase(locale);
  const visible = workspaces.filter(({ key, group }) =>
    [...t.workspaces[key], ...t.groups[group]].join(' ').normalize('NFKC').toLocaleLowerCase(locale).includes(normalized));
  const groups = (Object.keys(ADMIN_GROUPS) as AdminGroupKey[]).filter((group) => visible.some((item) => item.group === group));

  return <section aria-labelledby="admin-title" className="grid gap-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
    <header className="grid gap-4 border-b border-line-subtle pb-6 lg:grid-cols-[1fr_minmax(16rem,24rem)] lg:items-end">
      <div><p className="mb-2 text-sm font-medium text-brand-strong">{t.workspacesLabel}</p><h1 className="text-3xl font-semibold tracking-tight text-content-strong" id="admin-title">{t.title}</h1><p className="mt-2 max-w-2xl text-sm text-content-muted">{t.subtitle}</p></div>
      {workspaces.length ? <div className="grid gap-2"><Label htmlFor="admin-settings-search">{t.search}</Label><div className="relative"><Search aria-hidden="true" className="pointer-events-none absolute start-3 top-3 size-4 text-content-muted" /><Input className="bg-surface ps-9" id="admin-settings-search" onChange={(event) => setQuery(event.target.value)} placeholder={t.searchHint} type="search" value={query} /></div></div> : null}
    </header>
    {unavailable ? <div className="grid gap-4 rounded-md border border-line-subtle bg-surface p-6" role="alert">
      <div className="flex items-start gap-3"><AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-status-error" /><div className="grid gap-1"><h2 className="text-base font-semibold text-content-strong">{t.unavailableTitle}</h2><p className="text-sm text-content-muted">{t.unavailableBody}</p></div></div>
      {retryHref ? <Button asChild className="w-fit" size="sm" variant="outline"><a href={retryHref}>{t.retry}</a></Button> : null}
    </div> : workspaces.length ? <>
      <aside aria-label={t.setupTitle} className="rounded-md border border-line-subtle bg-surface-raised p-4"><h2 className="text-sm font-semibold text-content-strong">{t.setupTitle}</h2><p className="mt-1 text-sm text-content-muted">{t.setupHint}</p></aside>
      <nav aria-label={t.workspacesLabel} className="flex flex-wrap gap-2">{groups.map((group) => <Button asChild key={group} size="sm" variant="outline"><a href={`#admin-${group}`}>{t.groups[group][0]}</a></Button>)}</nav>
      <div aria-live="polite" className="sr-only" role="status">{t.resultCount(visible.length)}</div>
      {groups.map((group) => {
        const Icon = icons[group];
        return <section aria-labelledby={`admin-${group}-title`} className="scroll-mt-6 grid gap-4" id={`admin-${group}`} key={group}>
          <div className="flex items-start gap-3"><span className="shrink-0 rounded-md bg-surface-raised p-2 text-brand-strong"><Icon aria-hidden="true" className="size-5" /></span><div className="min-w-0 flex-1"><h2 className="text-lg font-semibold text-content-strong" id={`admin-${group}-title`}>{t.groups[group][0]}</h2><p className="mt-1 max-w-3xl text-sm text-content-muted">{t.groups[group][1]}</p></div></div>
          <ul className="grid gap-3 md:grid-cols-2">{visible.filter((item) => item.group === group).map(({ key, href, children }) => {
            const [title, description] = t.workspaces[key];
            return <li className="min-w-0" key={key}><Card className="flex h-full flex-col border-line-subtle bg-surface shadow-none"><CardHeader className="gap-2 p-5"><CardTitle className="text-base font-semibold tracking-normal"><a className="rounded-sm hover:text-brand-strong focus:outline-none focus:ring-2 focus:ring-ring" href={`${href}?locale=${locale}`}>{title}</a></CardTitle><CardDescription className="text-sm leading-6 text-content-muted">{description}</CardDescription></CardHeader><CardContent className="mt-auto grid gap-3 p-5 pt-0"><div><Button asChild size="sm" variant="outline"><a aria-label={`${t.open}: ${title}`} href={`${href}?locale=${locale}`}>{t.open}<ArrowUpRight aria-hidden="true" className="ms-2 size-4 rtl:-scale-x-100" /></a></Button></div>
              {children.map((child) => {
                const [childTitle, childDescription] = t.children[child.key];
                return <div className="rounded-md border border-line-subtle bg-surface-raised p-3" key={child.key}><p className="text-sm font-medium text-content-strong">{childTitle}</p><p className="mt-1 text-xs leading-5 text-content-muted">{childDescription}</p><Button asChild className="mt-2" size="sm" variant="ghost"><a aria-label={`${t.open}: ${childTitle}`} href={`${child.href}?locale=${locale}`}>{t.open}<ArrowUpRight aria-hidden="true" className="ms-2 size-4 rtl:-scale-x-100" /></a></Button></div>;
              })}
            </CardContent></Card></li>;
          })}</ul>
        </section>;
      })}
      {!visible.length ? <div className="rounded-md border border-line-subtle bg-surface p-8 text-center"><p className="text-sm text-content-muted" role="status">{t.noResults}</p><Button className="mt-4" onClick={() => setQuery('')} type="button" variant="outline">{t.clear}</Button></div> : null}
      <p className="border-t border-line-subtle pt-4 text-sm text-content-muted">{t.accessNote}</p>
    </> : <p className="rounded-md border border-line-subtle bg-surface p-6 text-sm text-content-muted" role="status">{t.noAccess}</p>}
  </section>;
}
