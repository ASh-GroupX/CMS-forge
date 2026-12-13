'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { createDepartmentCustomField } from './actions';
import { Checkbox } from '../../../../components/ui/checkbox';
import { ticketPhoneRuleAdmin } from '../../../../i18n/staff-ticket-phone-rule';
import { ticketReferenceFieldAdmin } from '../../../../i18n/staff-ticket-reference-fields';

interface AddCustomFieldFormProps {
  departmentId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function AddCustomFieldForm({ departmentId, onSuccess, onCancel }: AddCustomFieldFormProps) {
  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [fieldType, setFieldType] = useState('TEXT');
  const [optionsStr, setOptionsStr] = useState('');
  const [isRequired, setIsRequired] = useState(false);
  const [phoneDuplicateCheck, setPhoneDuplicateCheck] = useState(false);
  const [placeholderEn, setPlaceholderEn] = useState('');
  const [placeholderAr, setPlaceholderAr] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !nameAr.trim()) {
      return toast.error('Both English and Arabic field names are required');
    }
    const options =
      fieldType === 'DROPDOWN'
        ? optionsStr.split(',').map((o) => o.trim()).filter(Boolean)
        : [];

    setSaving(true);
    try {
      await createDepartmentCustomField(departmentId, {
        nameEn: nameEn.trim(),
        nameAr: nameAr.trim(),
        fieldType,
        options,
        placeholderEn: placeholderEn.trim() || undefined,
        placeholderAr: placeholderAr.trim() || undefined,
        isRequired,
        phoneDuplicateCheck,
      });
      toast.success('Custom field created / تم إضافة الحقل بنجاح');
      onSuccess();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create field');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mb-5 rounded-xl border border-brand/30 bg-surface-canvas p-4 flex flex-col gap-3">
      <div className="text-sm font-bold text-brand">New Custom Field / حقل مخصص جديد</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-content-strong">English Label *</label>
          <input
            required
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="e.g. Asset Serial #"
            className="w-full mt-1 rounded-lg border border-line-subtle bg-surface p-2 text-xs focus:border-brand focus:outline-none"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-content-strong">Arabic Label * (الاسم بالعربية)</label>
          <input
            required
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            placeholder="مثال: الرقم التسلسلي للجهاز"
            className="w-full mt-1 rounded-lg border border-line-subtle bg-surface p-2 text-xs focus:border-brand focus:outline-none"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-content-strong">Field Type</label>
          <select
            disabled={phoneDuplicateCheck}
            value={fieldType}
            onChange={(e) => {
              const next = e.target.value;
              setFieldType(next);
              if (next === 'CAR_MODEL' || next === 'ROOT_CAUSE') {
                if (!nameEn.trim()) setNameEn(ticketReferenceFieldAdmin.defaults[next].nameEn);
                if (!nameAr.trim()) setNameAr(ticketReferenceFieldAdmin.defaults[next].nameAr);
              }
            }}
            className="w-full mt-1 rounded-lg border border-line-subtle bg-surface p-2 text-xs focus:border-brand focus:outline-none"
          >
            <option value="TEXT">Short Text (نص قصير)</option>
            <option value="NUMBER">Number (رقم)</option>
            <option value="DROPDOWN">Dropdown List (قائمة خيارات)</option>
            <option value="DATE">Date (تاريخ)</option>
            <option value="TEXTAREA">Long Text (نص طويل)</option>
            <option value="CAR_MODEL">{ticketReferenceFieldAdmin.types.CAR_MODEL}</option>
            <option value="ROOT_CAUSE">{ticketReferenceFieldAdmin.types.ROOT_CAUSE}</option>
          </select>
          {(fieldType === 'CAR_MODEL' || fieldType === 'ROOT_CAUSE') && (
            <p className="mt-1 text-xs text-content-muted">{ticketReferenceFieldAdmin.hint}</p>
          )}
        </div>
        {fieldType === 'DROPDOWN' && (
          <div>
            <label className="text-xs font-semibold text-content-strong">Options (comma-separated)</label>
            <input
              value={optionsStr}
              onChange={(e) => setOptionsStr(e.target.value)}
              placeholder="Option 1, Option 2, Option 3"
              className="w-full mt-1 rounded-lg border border-line-subtle bg-surface p-2 text-xs focus:border-brand focus:outline-none"
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 mt-1">
        <label className="flex items-center gap-2 text-xs font-semibold text-content-strong cursor-pointer">
          <input
            type="checkbox"
            checked={!phoneDuplicateCheck && isRequired}
            disabled={phoneDuplicateCheck}
            onChange={(e) => setIsRequired(e.target.checked)}
            className="rounded text-brand"
          />
          Required field (حقل إلزامي عند إنشاء التذكرة)
        </label>
      </div>

      <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-border p-3 text-sm">
        <Checkbox aria-label={ticketPhoneRuleAdmin.label} checked={phoneDuplicateCheck} onCheckedChange={checked => {
          setPhoneDuplicateCheck(checked === true);
          if (checked === true) { setFieldType('TEXT'); setIsRequired(false); if (!nameEn) setNameEn(ticketPhoneRuleAdmin.nameEn); if (!nameAr) setNameAr(ticketPhoneRuleAdmin.nameAr); }
        }} />
        <span><span className="block font-semibold">{ticketPhoneRuleAdmin.label}</span><span className="mt-1 block text-xs text-muted-foreground">{ticketPhoneRuleAdmin.hint}</span></span>
      </label>

      <div className="flex justify-end gap-2 mt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-content-muted hover:bg-surface-raised"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-hover disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Field / حفظ'}
        </button>
      </div>
    </form>
  );
}
