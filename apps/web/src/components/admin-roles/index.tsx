"use client";

import React, { useRef, useState } from 'react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { FormSelect } from '../ui/form-select';
import { adminRolesText } from '../../i18n/staff-admin-roles';
import { staffShellText, type Locale } from '../../i18n/staff-shell';
import type { AdminRolesData } from '../../lib/staff-admin-roles-api';
import { ActionDialog } from '../shared/action-dialog';

type RoleAction = (formData: FormData) => void | Promise<void>;
type RoleState = 'success' | 'validation' | 'conflict' | 'error';

export function AdminRoles({ createAction, data, locale, state, updateAction }: { createAction?: RoleAction; data?: AdminRolesData | null; locale: Locale; state?: RoleState | undefined; updateAction?: RoleAction }) {
  const t = adminRolesText[locale];
  return <Card aria-label={t.title} className="rounded-md shadow-sm" dir={staffShellText[locale].dir}>
    <CardHeader className="border-b p-4"><CardTitle className="text-lg tracking-normal">{t.title}</CardTitle><CardDescription>{t.subtitle}</CardDescription></CardHeader>
    <CardContent className="grid gap-5 p-4">
      {state ? <p className="rounded-sm border bg-muted/40 px-3 py-2 text-sm" role={state === 'success' ? 'status' : 'alert'}>{t.states[state]}</p> : null}
      {createAction && data ? <CreateRoleForm action={createAction} data={data} locale={locale} /> : null}
      <section aria-label={t.roleList}><h2 className="mb-3 text-sm font-semibold">{t.roleList}</h2><div className="grid gap-3 md:grid-cols-2">
        {(data?.roles ?? []).map((role) => <article className="rounded-md border bg-muted/20 p-3" key={role.id}>
          <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{localizedName(role, locale)}</h3><p className="text-xs text-muted-foreground">{role.code}</p></div><Badge variant={role.isSystem ? 'secondary' : 'outline'}>{role.isSystem ? t.system : t.custom}</Badge></div>
          <p className="mt-3 text-sm text-muted-foreground">{role.permissions.map((permission) => localizedName(permission, locale)).join(', ')}</p>
          {updateAction && data && role.code !== 'CUSTOMER_PORTAL' ? <EditPermissionsForm action={updateAction} data={data} locale={locale} role={role} /> : role.code === 'CUSTOMER_PORTAL' ? <p className="mt-3 text-xs text-muted-foreground">{t.systemLocked}</p> : null}
        </article>)}
      </div>{data && data.roles.length === 0 ? <p className="text-sm text-muted-foreground" role="status">{t.noRoles}</p> : null}</section>
    </CardContent>
  </Card>;
}

function EditPermissionsForm({ action, data, locale, role }: { action: RoleAction; data: AdminRolesData; locale: Locale; role: AdminRolesData['roles'][number] }) {
  const t = adminRolesText[locale];
  const formRef = useRef<HTMLFormElement>(null);
  const initialCodes = role.permissions.map(({ code }) => code);
  const [selected, setSelected] = useState(initialCodes);
  const [reviewOpen, setReviewOpen] = useState(false);
  const added = selected.filter((code) => !initialCodes.includes(code));
  const removed = initialCodes.filter((code) => !selected.includes(code));
  return <details className="mt-3 rounded-sm border bg-background p-2"><summary className="cursor-pointer text-sm font-semibold">{t.editPermissions}</summary>
    <form action={action} className="mt-3 grid gap-2" ref={formRef}><input name="id" type="hidden" value={role.id} /><input name="locale" type="hidden" value={locale} /><input name="expectedUpdatedAt" type="hidden" value={role.updatedAt} />
      <PermissionChecklist copyEnabled data={data} initialCodes={initialCodes} locale={locale} onSelectedChange={setSelected} role={role} selected={selected} />
      <Button onClick={() => setReviewOpen(true)} size="sm" type="button">{t.savePermissions}</Button>
    </form>
    <ActionDialog description={t.reviewDescription} footer={<><Button onClick={() => setReviewOpen(false)} type="button" variant="outline">{t.cancel}</Button><Button disabled={!added.length && !removed.length} onClick={() => { setReviewOpen(false); formRef.current?.requestSubmit(); }} type="button">{t.confirm}</Button></>} onOpenChange={setReviewOpen} open={reviewOpen} title={t.reviewTitle}>
      <dl className="grid gap-2 text-sm"><div><dt className="font-semibold">{t.affectedUsers}</dt><dd>{new Intl.NumberFormat(locale).format(role.affectedActiveUserCount)}</dd></div><ChangeList label={t.added} locale={locale} codes={added} data={data} /><ChangeList label={t.removed} locale={locale} codes={removed} data={data} /></dl>
      {!added.length && !removed.length ? <p className="mt-2 text-sm text-muted-foreground">{t.noChanges}</p> : null}
    </ActionDialog>
  </details>;
}

function ChangeList({ codes, data, label, locale }: { codes: string[]; data: AdminRolesData; label: string; locale: Locale }) {
  return <div><dt className="font-semibold">{label}</dt><dd>{codes.length ? codes.map((code) => localizedName(data.permissions.find((permission) => permission.code === code) ?? { nameEn: code }, locale)).join(', ') : '—'}</dd></div>;
}

function CreateRoleForm({ action, data, locale }: { action: RoleAction; data: AdminRolesData; locale: Locale }) {
  const t = adminRolesText[locale];
  return <form action={action} className="grid gap-3 rounded-md border bg-muted/40 p-3 md:grid-cols-2">
    <input name="locale" type="hidden" value={locale} />
    <Field label={t.code} name="code" pattern="[A-Za-z][A-Za-z0-9_]{2,63}" />
    <Field label={t.nameEn} name="nameEn" />
    <Field label={t.nameAr} name="nameAr" />
    <div className="grid gap-1 md:col-span-2"><Label>{t.permissions}</Label><PermissionChecklist copyEnabled data={data} initialCodes={['STAFF_LOGIN', 'ROLE_VIEW_BOTH']} locale={locale} /><p className="text-xs text-muted-foreground">{t.selectHelp}</p></div>
    <Button className="md:col-span-2" type="submit">{t.create}</Button>
  </form>;
}

function Field({ label, name, pattern }: { label: string; name: string; pattern?: string }) {
  return <div className="grid gap-1"><Label htmlFor={name}>{label}</Label><Input id={name} name={name} pattern={pattern} required /></div>;
}

function PermissionChecklist({ copyEnabled, data, initialCodes, locale, onSelectedChange, role, selected: controlledSelected }: { copyEnabled?: boolean; data: AdminRolesData; initialCodes: string[]; locale: Locale; onSelectedChange?: (codes: string[]) => void; role?: AdminRolesData['roles'][number]; selected?: string[] }) {
  const t = adminRolesText[locale];
  const [localSelected, setLocalSelected] = useState(initialCodes);
  const selected = controlledSelected ?? localSelected;
  const setSelected = (value: string[]) => { setLocalSelected(value); onSelectedChange?.(value); };
  const permissions = data.permissions.filter(({ code }) => code !== 'PORTAL_SUBMIT'
    && (!role?.isSystem || !/^ROLE_(VIEW|NAV)_/.test(code)));
  const copyFrom = (roleId: string) => {
    const source = data.roles.find(({ id }) => id === roleId);
    if (source) {
      const codes = source.permissions.map(({ code }) => code).filter((code) => !role?.isSystem || !/^ROLE_(VIEW|NAV)_/.test(code));
      setSelected(role?.isSystem || codes.some((code) => code.startsWith('ROLE_VIEW_')) ? codes : [...codes, 'ROLE_VIEW_BOTH']);
    }
  };
  return <div className="grid gap-3 rounded-md border border-input bg-background p-3">
    {copyEnabled ? <label className="grid gap-1 text-sm font-medium">{t.copyPermissions}<FormSelect onValueChange={copyFrom} options={data.roles.filter(({ id, code }) => id !== role?.id && code !== 'CUSTOMER_PORTAL').map((source) => ({ label: localizedName(source, locale), value: source.id }))} placeholder={t.selectRole} /></label> : null}
    {!role?.isSystem ? <p className="text-xs text-muted-foreground">{t.navigationHelp}</p> : null}
    {Object.entries(t.permissionGroups).map(([key, group]) => {
      const groupPermissions = permissions.filter(({ code }) => permissionGroup(code) === key);
      return groupPermissions.length ? <fieldset className="grid gap-2" disabled={group === t.permissionGroups.navigation && !selected.includes('ROLE_VIEW_CUSTOM')} key={group}><legend className="text-sm font-semibold">{group}</legend><div className="grid gap-2 sm:grid-cols-2">
        {groupPermissions.map((permission) => <label className="flex items-start gap-2 rounded-sm border border-border p-2 text-sm" key={permission.id}><input checked={selected.includes(permission.code)} className="mt-1 size-4 accent-primary" name="permissionCodes" onChange={(event) => {
          const code = permission.code;
          if (code.startsWith('ROLE_VIEW_')) setSelected([...selected.filter((item) => !/^ROLE_(VIEW|NAV)_/.test(item)), code]);
          else setSelected(event.target.checked ? [...selected, code] : selected.filter((item) => item !== code));
        }} type={permission.code.startsWith('ROLE_VIEW_') ? 'radio' : 'checkbox'} value={permission.code} /><span><span className="block font-medium">{localizedName(permission, locale)}</span><span className="block text-xs text-muted-foreground">{permissionDescription(permission.code, localizedName(permission, locale), t)}</span><span className="block text-xs text-muted-foreground"><bdi>{permission.code}</bdi></span></span></label>)}
      </div></fieldset> : null;
    })}
  </div>;
}

function localizedName(item: { nameAr?: string | null; nameEn: string }, locale: Locale): string {
  return locale === 'ar' && item.nameAr ? item.nameAr : item.nameEn;
}

function permissionGroup(code: string): keyof (typeof adminRolesText)['en']['permissionGroups'] {
  if (code.startsWith('ROLE_VIEW_')) return 'view';
  if (code.startsWith('ROLE_NAV_')) return 'navigation';
  if (code === 'STAFF_LOGIN') return 'access';
  if (code.startsWith('COMPLAINT_')) return 'complaints';
  if (code.startsWith('ATTACHMENT_') || code.startsWith('COMPENSATION_')) return 'operations';
  if (code.startsWith('TICKET_') || code.startsWith('BYPASS_TICKET_')) return 'tickets';
  if (code.startsWith('BOOKING_')) return 'booking';
  if (code.startsWith('TASK_')) return 'tasks';
  if (code.startsWith('DEAL_')) return 'deals';
  if (code.startsWith('CASE_')) return 'cases';
  if (code.startsWith('ASSIGNMENT_')) return 'assignments';
  if (code.startsWith('REPORT_') || code.startsWith('AUDIT_')) return 'reporting';
  if (/^(USERS|ROLES|MASTER_DATA|SLA|NOTIFICATIONS|INTEGRATIONS|COMMUNICATION_GROUPS|PORTAL_INTAKE)_/.test(code)) return 'administration';
  return 'other';
}

function permissionDescription(code: string, label: string, t: (typeof adminRolesText)[Locale]): string {
  if (code.startsWith('ROLE_NAV_')) return t.pageHelp.replace('{page}', label);
  return t.permissionHelp[code] ?? t.defaultPermissionHelp;
}
