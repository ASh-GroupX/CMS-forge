'use client';

import React, { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FormSelect } from '@/components/ui/form-select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ticketCloseText } from '../../../../i18n/staff-ticket-close';
import { closeTicketNotCompleted } from '../../../../lib/staff-ticket-close-actions';
import { closeReasonsFor, type TicketCloseReason } from '../../../../lib/ticket-close-reasons';

type Reason = TicketCloseReason;

export function TicketCloseButton({ ticket, reasons, locale }: { ticket: any; reasons?: Reason[]; locale: string }) {
  const isAr = locale === 'ar';
  const t = ticketCloseText[isAr ? 'ar' : 'en'];
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reasonId, setReasonId] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const options = closeReasonsFor(reasons, ticket.targetDepartmentId, ticket.requestedBy?.departmentId);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reasonId) { setError(t.required); return; }
    setError(null);
    startTransition(async () => {
      const result = await closeTicketNotCompleted(ticket.id, reasonId, details);
      if (!result.success) { setError(result.error || t.failed); return; }
      toast.success(t.success);
      setOpen(false);
      setReasonId('');
      setDetails('');
      router.refresh();
    });
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface-sunken text-content-strong px-3 py-1.5 text-sm font-bold hover:bg-surface-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
        <XCircle className="size-4" aria-hidden="true" /> {t.button}
      </button>
      <Dialog open={open} onOpenChange={(next) => { if (!isPending) { setOpen(next); setError(null); } }}>
        <DialogContent dir={isAr ? 'rtl' : 'ltr'}>
          <DialogHeader>
            <DialogTitle>{t.title}</DialogTitle>
            <DialogDescription>{t.hint}</DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={onSubmit}>
            <div className="grid gap-1.5">
              <Label htmlFor="ticket-close-reason">{t.reason}</Label>
              {options.length === 0 ? (
                <p className="rounded-md border border-status-warning-border bg-status-warning-bg px-3 py-2 text-sm text-content-strong" role="status">{t.empty}</p>
              ) : (
                <FormSelect
                  id="ticket-close-reason"
                  aria-label={t.reason}
                  aria-invalid={Boolean(error && !reasonId)}
                  disabled={isPending}
                  onValueChange={(value) => { setReasonId(value); setError(null); }}
                  options={options.map((reason) => ({ value: reason.id, label: isAr && reason.reasonAr ? reason.reasonAr : reason.reasonEn }))}
                  placeholder={t.choose}
                  value={reasonId}
                />
              )}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ticket-close-details">{t.details}</Label>
              <Textarea id="ticket-close-details" rows={3} maxLength={2000} placeholder={t.detailsPlaceholder} value={details} onChange={(event) => setDetails(event.target.value)} disabled={isPending} />
            </div>
            {error ? <p className="text-xs font-semibold text-status-error" role="alert">{error}</p> : null}
            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={isPending}>{t.cancel}</Button>
              <Button type="submit" variant="destructive" disabled={isPending || options.length === 0}>{isPending ? t.submitting : t.submit}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
