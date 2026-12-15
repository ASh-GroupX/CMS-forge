'use client';

import React, { useMemo, useState } from 'react';
import { FormSelect } from '../../../../components/ui/form-select';
import { Label } from '../../../../components/ui/label';
import { ticketReferenceFieldText } from '../../../../i18n/staff-ticket-reference-fields';
import type { TicketReferenceOptions } from '../../../../lib/ticket-field-values';

type Props = {
  fieldId: string; label: string; required: boolean; isAr: boolean; disabled?: boolean;
  value: string; options: TicketReferenceOptions; onChange: (value: string) => void;
};

/** Car picker that offers the same make → model list as the CRM complaint form; the value is the model id. */
export function TicketCarField({ fieldId, label, required, isAr, disabled, value, options, onChange }: Props) {
  const t = ticketReferenceFieldText[isAr ? 'ar' : 'en'];
  const cars = options.carModels;
  const brands = useMemo(() => [...new Set(cars.map((car) => car.brand))].sort((a, b) => a.localeCompare(b)), [cars]);
  const [brand, setBrand] = useState(() => cars.find((car) => car.id === value)?.brand ?? '');
  const models = cars.filter((car) => car.brand === brand);
  return (
    <fieldset className="grid gap-2 sm:col-span-2">
      <legend className="text-sm font-bold text-content-strong">{label}{required && <span className="text-status-error"> *</span>}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor={`${fieldId}-brand`} className="text-xs text-content-muted">{t.brand}</Label>
          <FormSelect id={`${fieldId}-brand`} aria-label={`${label} — ${t.brand}`} value={brand} disabled={disabled || !cars.length}
            placeholder={t.chooseBrand} options={brands.map((item) => ({ value: item, label: item }))}
            onValueChange={(next) => { setBrand(next); onChange(''); }} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${fieldId}-model`} className="text-xs text-content-muted">{t.model}</Label>
          <FormSelect id={`${fieldId}-model`} aria-label={`${label} — ${t.model}`} value={value} disabled={disabled || !brand}
            required={required} placeholder={t.chooseModel} onValueChange={onChange}
            options={models.map((car) => ({ value: car.id, label: isAr ? car.nameAr : car.nameEn }))} />
        </div>
      </div>
      {!cars.length && <p role="status" className="text-xs text-content-muted">{t.emptyCars}</p>}
    </fieldset>
  );
}

/** Root cause picker backed by the CRM complaint root cause list; the value is the root cause id. */
export function TicketRootCauseField({ fieldId, label, required, isAr, disabled, value, options, onChange }: Props) {
  const t = ticketReferenceFieldText[isAr ? 'ar' : 'en'];
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={fieldId} className="text-sm font-bold text-content-strong">{label}{required && <span className="text-status-error"> *</span>}</Label>
      <FormSelect id={fieldId} aria-label={label} value={value} disabled={disabled || !options.rootCauses.length} required={required}
        placeholder={t.chooseRootCause} onValueChange={onChange}
        options={options.rootCauses.map((cause) => ({ value: cause.id, label: isAr ? cause.nameAr : cause.nameEn }))} />
      {!options.rootCauses.length && <p role="status" className="text-xs text-content-muted">{t.emptyRootCauses}</p>}
    </div>
  );
}
