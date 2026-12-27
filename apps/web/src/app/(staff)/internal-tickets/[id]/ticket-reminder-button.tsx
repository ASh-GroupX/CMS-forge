'use client';

import React, { useEffect, useId, useState } from 'react';
import { AlarmClock, X } from 'lucide-react';
import { toast } from 'sonner';
import { createTicketReminderAction, type ReminderInput } from '../../../../lib/staff-reminder-actions';
import { remindersText } from '../../../../i18n/staff-reminders';
import type { Locale } from '../../../../i18n/staff-shell';

type Choice = { id: 'ONE_HOUR' | 'TWO_DAYS' | 'ONE_WEEK' | 'PICK'; label: string };

/** Lets the signed-in user schedule a private reminder for this ticket. The server decides the time. */
export function TicketReminderButton({ ticketId, locale = 'en' }: { ticketId: string; locale?: Locale }) {
  const copy = remindersText[locale];
  const titleId = useId();
  const noteId = useId();
  const dateId = useId();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Choice['id']>('ONE_HOUR');
  const [remindAt, setRemindAt] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const choices: Choice[] = [
    { id: 'ONE_HOUR', label: copy.presetHour },
    { id: 'TWO_DAYS', label: copy.presetTwoDays },
    { id: 'ONE_WEEK', label: copy.presetWeek },
    { id: 'PICK', label: copy.pickDate },
  ];

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving) setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving]);

  const close = () => { if (!saving) setOpen(false); };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const selected = choice;
    let input: ReminderInput;
    if (selected === 'PICK') {
      if (!remindAt) return toast.error(copy.pickRequired);
      const date = new Date(remindAt);
      if (Number.isNaN(date.getTime())) return toast.error(copy.pickRequired);
      if (date.getTime() <= Date.now() || date.getTime() > Date.now() + 365 * 24 * 60 * 60 * 1000) return toast.error(copy.pickFuture);
      input = { remindAt: date.toISOString() };
    } else {
      input = { preset: selected };
    }

    setSaving(true);
    try {
      const trimmed = note.trim();
      const result = await createTicketReminderAction(ticketId, trimmed ? { ...input, note: trimmed } : input);
      if (!result.ok) { toast.error(copy.createFailed); return; }
      toast.success(copy.created);
      setOpen(false);
      setNote('');
      setChoice('ONE_HOUR');
      setRemindAt('');
    } catch {
      toast.error(copy.createFailed);
    } finally {
      setSaving(false);
    }
  };

  const minLocal = toLocalInputValue(new Date());

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-lg border border-line-subtle bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-surface-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <AlarmClock className="size-4" aria-hidden="true" />
        {copy.remindMe}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
          <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 id={titleId} className="text-xl font-bold text-content-strong">{copy.dialogTitle}</h2>
              <button type="button" onClick={close} aria-label={copy.cancel} className="rounded-md p-1 hover:bg-surface-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={save} className="flex flex-col gap-4">
              <div role="radiogroup" aria-label={copy.remindMe} className="grid grid-cols-2 gap-2">
                {choices.map((option) => {
                  const selected = choice === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={saving}
                      onClick={() => setChoice(option.id)}
                      className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50 ${selected ? 'border-brand bg-brand/10 text-brand' : 'border-line-subtle bg-surface-canvas text-content-strong hover:bg-surface-raised'}`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {choice === 'PICK' && (
                <div>
                  <label htmlFor={dateId} className="mb-1 block text-sm font-semibold text-content-strong">{copy.dateLabel}</label>
                  <input
                    id={dateId}
                    type="datetime-local"
                    min={minLocal}
                    value={remindAt}
                    disabled={saving}
                    onChange={(event) => setRemindAt(event.target.value)}
                    className="w-full rounded-lg border border-line-subtle bg-surface-canvas px-3 py-2 outline-none focus:border-brand"
                    required
                  />
                </div>
              )}

              <div>
                <label htmlFor={noteId} className="mb-1 block text-sm font-semibold text-content-strong">{copy.noteLabel}</label>
                <textarea
                  id={noteId}
                  rows={3}
                  maxLength={500}
                  value={note}
                  disabled={saving}
                  placeholder={copy.notePlaceholder}
                  onChange={(event) => setNote(event.target.value)}
                  className="w-full rounded-lg border border-line-subtle bg-surface-canvas px-3 py-2 outline-none focus:border-brand"
                />
              </div>

              <div className="mt-2 flex justify-end gap-2">
                <button type="button" onClick={close} disabled={saving} className="rounded-lg px-4 py-2 text-sm font-semibold hover:bg-surface-canvas disabled:opacity-50">
                  {copy.cancel}
                </button>
                <button type="submit" disabled={saving} className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-hover disabled:opacity-50">
                  {saving ? copy.saving : copy.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

/** Formats a date as the value a datetime-local input expects, in the browser's own time zone. */
function toLocalInputValue(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
