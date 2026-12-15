'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../../../components/ui/button';
import { CustomFieldsRenderer, type CustomFieldDef } from '../new/custom-fields-renderer';
import { ticketReferenceFieldText } from '../../../../i18n/staff-ticket-reference-fields';
import { ticketPhoneRuleText } from '../../../../i18n/staff-ticket-phone-rule';
import { updateTicketFieldValues } from '../../../../lib/staff-ticket-fields-actions';
import { formatTicketFieldValue, toEditableValue, visibleTicketFields, type TicketReferenceOptions } from '../../../../lib/ticket-field-values';

type Props = {
  ticketId: string; isAr: boolean; canEdit: boolean; fields: CustomFieldDef[];
  values: Record<string, unknown>; referenceOptions: TicketReferenceOptions;
};

/** Department fields on a ticket; receiving-department managers can fill them in later (e.g. after calling the customer). */
export function TicketDepartmentFields({ ticketId, isAr, canEdit, fields, values, referenceOptions }: Props) {
  const t = ticketReferenceFieldText[isAr ? 'ar' : 'en'];
  const router = useRouter();
  const shown = visibleTicketFields(fields, values);
  const editable = fields.filter((field) => field.isActive);
  const initialDraft = () => Object.fromEntries(editable.map((field) => [field.id, toEditableValue(field, values[field.id])]));
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Record<string, string | number>>(initialDraft);
  const [acknowledged, setAcknowledged] = useState<Record<string, boolean>>({});
  const [lookupVersion, setLookupVersion] = useState(0);
  const extraKeys = Object.keys(values).filter((key) => !fields.some((field) => field.id === key));
  if (!shown.length && !extraKeys.length) return null;

  async function save() {
    setSaving(true);
    const payload = Object.fromEntries(editable.map((field) => [field.id, draft[field.id] === '' || draft[field.id] === undefined ? null : draft[field.id]!]));
    const result = await updateTicketFieldValues(ticketId, payload, Object.keys(acknowledged).filter((id) => acknowledged[id]));
    setSaving(false);
    if (result.code === 'DUPLICATE_CUSTOMER_PHONE') { setLookupVersion((value) => value + 1); toast.error(ticketPhoneRuleText[isAr ? 'ar' : 'en'].duplicate); return; }
    if (!result.success) { toast.error(result.error || t.failed); return; }
    toast.success(t.saved);
    setEditing(false);
    router.refresh();
  }

  return (
    <section aria-label={t.editTitle} className="mt-4 flex flex-col gap-3 rounded-xl border border-line-subtle bg-surface-canvas/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-content-muted">{t.editTitle}</h4>
          {canEdit && <p className="mt-1 text-xs text-content-subtle">{t.editHint}</p>}
        </div>
        {canEdit && !editing && editable.length > 0 && (
          <Button type="button" size="sm" variant="outline" onClick={() => { setDraft(initialDraft()); setAcknowledged({}); setEditing(true); }}>
            <Pencil className="size-3.5" aria-hidden />{t.edit}
          </Button>
        )}
      </div>
      {editing ? (
        <form className="flex flex-col gap-3" onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <CustomFieldsRenderer isAr={isAr} fields={editable} excludeTicketId={ticketId} lookupVersion={lookupVersion}
            onPhoneAcknowledge={(fieldId, accepted) => setAcknowledged((previous) => ({ ...previous, [fieldId]: accepted }))} values={draft} referenceOptions={referenceOptions}
            onChange={(fieldId, value) => setDraft((previous) => ({ ...previous, [fieldId]: value }))} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => setEditing(false)}>{t.cancel}</Button>
            <Button type="submit" size="sm" disabled={saving}>{saving ? t.saving : t.save}</Button>
          </div>
        </form>
      ) : (
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {[...shown.map((field) => ({ key: field.id, label: isAr && field.nameAr ? field.nameAr : field.nameEn })),
            ...extraKeys.map((key) => ({ key, label: key }))].map(({ key, label }) => (
            <div key={key} className="flex flex-col rounded-lg border border-line-subtle bg-surface p-2.5">
              <dt className="text-[11px] font-bold text-content-muted">{label}</dt>
              <dd className="break-words text-sm font-semibold text-content-strong">{formatTicketFieldValue(values[key], isAr, t)}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
