import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { ArrowLeft, FileText, Send, Paperclip, MessageSquare, History, UserPlus, Clock, Star, AlertCircle, CheckCircle2, ChevronRight, ChevronDown, User } from 'lucide-react';
import { getDepartmentFormFields, getTicketDetails, getTicketOptions } from '../../../../lib/staff-internal-tickets-actions';
import { canEditTicketFields, emptyReferenceOptions, isReferenceField } from '../../../../lib/ticket-field-values';
import { getStaffSessionPrincipal } from '../../../../lib/staff-session-api';
import { resolveLocale } from '../../../../i18n/staff-shell';
import { internalTicketStatusLabel } from '../../../../i18n/domain-labels';
import { internalTicketStatusLabelFor, ticketCloseText } from '../../../../i18n/staff-ticket-close';
import { reportsAnalyticsI18n } from '../../../../i18n/staff-reports-analytics';
import { staffDetailBackHref } from '../../../../lib/staff-report-navigation';
import { staffNavigationText } from '../../../../i18n/staff-navigation';
import { TicketActionButtons } from './ticket-action-buttons';
import { TicketReminderButton } from './ticket-reminder-button';
import { TicketNoteForm } from './ticket-note-form';
import { TicketDepartmentFields } from './ticket-department-fields';
import { TicketStopwatch } from '../ticket-stopwatch';
import { TicketStatusExplanation } from './ticket-status-explanation';
import { workingNotesText } from '../../../../i18n/staff-working-notes';

export default async function TicketDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ locale?: string; returnTo?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const requestHeaders = await headers();
  const locale = resolveLocale(query?.locale ?? requestHeaders.get('x-cms-locale') ?? undefined);
  const isAr = locale === 'ar';
  const backHref = staffDetailBackHref(query?.returnTo, locale, 'tickets');
  const reportReturn = ['reports', 'complaint-reports', 'ticket-reports'].includes(query?.returnTo ?? '');
  const backLabel = query?.returnTo === 'new-ticket' ? staffNavigationText[locale].backToDraft : reportReturn ? reportsAnalyticsI18n[locale].statusBoard.backToReports : reportsAnalyticsI18n[locale].statusBoard.backToTickets;
  const principal = await getStaffSessionPrincipal();
  
  const [ticket, options] = await Promise.all([
    getTicketDetails(id),
    getTicketOptions()
  ]);

  const ticketFieldDefs = [...(ticket?.targetDepartment?.ticketCustomFields ?? [])].sort((a: any, b: any) => a.order - b.order);
  const referenceOptions = ticketFieldDefs.some((field: any) => field.isActive && isReferenceField(field))
    ? (await getDepartmentFormFields(ticket.targetDepartmentId)).referenceOptions ?? emptyReferenceOptions
    : emptyReferenceOptions;

  if (!ticket) {
    return <div className="space-y-4 p-8 text-center text-content-muted"><Link data-preserve-client-navigation href={backHref} className="inline-flex items-center gap-2 font-semibold text-brand hover:underline"><ArrowLeft className="size-4 rtl:rotate-180" />{backLabel}</Link><p>{isAr ? 'لم يتم العثور على التذكرة' : 'Ticket not found'}</p></div>;
  }

  return (
    <div className="space-y-4">
      <Link data-preserve-client-navigation href={backHref} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-content-muted transition-colors hover:bg-surface-raised hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        <ArrowLeft className="size-4 rtl:rotate-180" />{backLabel}
      </Link>
      <div className="grid h-[calc(100vh-17rem)] min-h-[600px] grid-cols-1 md:grid-cols-[1fr_2fr] gap-6">
      
      <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line-subtle bg-surface shadow-sm">
        <div className="border-b border-line-subtle bg-surface-canvas/50 px-4 py-3">
          <h3 className="font-semibold text-content-strong flex items-center gap-2">
            <FileText className="size-4 text-brand" />
            {workingNotesText[locale].title}
          </h3>
        </div>
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-surface/30">
          {!ticket.notes || ticket.notes.length === 0 ? (
            <p className="text-sm text-content-muted text-center">{workingNotesText[locale].notesEmpty}</p>
          ) : (
            ticket.notes.map((note: any) => (
              <div key={note.id} className="flex min-w-0 gap-3">
                <div className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-brand/10 text-brand font-bold text-xs">
                  {note.author?.nameEn?.[0] || 'U'}
                </div>
                <div className="flex min-w-0 flex-1 flex-col rounded-xl rounded-tl-sm border border-line-subtle bg-surface p-3 shadow-sm">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-sm font-bold text-content-strong">{(isAr ? note.author?.nameAr || note.author?.nameEn : note.author?.nameEn) || workingNotesText[locale].unknownAuthor}</span>
                    <span className="text-[10px] font-medium text-content-muted">{new Date(note.createdAt).toLocaleString(isAr ? 'ar-JO' : 'en-US', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Amman' })}</span>
                  </div>
                  <p className="break-words text-sm leading-relaxed text-content-strong whitespace-pre-wrap [overflow-wrap:anywhere]">{note.content}</p>
                  {ticket.activities?.filter((activity: any) => activity.action === 'NOTE_ADDED' && activity.details?.noteId === note.id && Array.isArray(activity.details?.mentions)).map((activity: any) => <p key={activity.id} aria-label={workingNotesText[locale].selected} className="mt-2 text-xs font-medium text-brand-strong">{activity.details.mentions.map((mention: { userId: string; name: string; nameAr: string }) => <bdi className="me-2 inline-block" key={mention.userId}>@{isAr ? mention.nameAr || mention.name : mention.name}</bdi>)}</p>)}
                  {note.attachments && note.attachments.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-line-subtle flex flex-col gap-1.5">
                      <span className="text-xs font-bold text-content-muted">Attachments</span>
                      <div className="flex flex-wrap gap-2">
                        {note.attachments.map((att: any) => (
                          <a 
                            key={att.id} 
                            href={`/api/internal-tickets/${ticket.id}/notes/${note.id}/attachments/${att.id}/download?redirect=1`}
                            target="_blank"
                            rel="noopener noreferrer"
                            download={att.fileName && att.fileName.includes('.') ? att.fileName : `${att.fileName || 'image'}${att.contentType?.includes('png') ? '.png' : att.contentType?.includes('webp') ? '.webp' : '.jpg'}`}
                            className="flex items-center gap-1.5 rounded-lg border border-line-subtle bg-surface-canvas px-2 py-1.5 hover:bg-surface-raised hover:border-brand/30 transition-colors"
                          >
                            <Paperclip className="size-3.5 text-content-muted" />
                            <span className="text-xs font-medium text-content-strong truncate max-w-[120px]" title={att.fileName}>{att.fileName}</span>
                            <span className="text-[10px] text-content-muted">({Math.round(att.sizeBytes / 1024)}KB)</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="border-t border-line-subtle p-3 bg-surface-canvas">
          <TicketNoteForm ticketId={id} locale={locale} />
        </div>
      </div>

      <div className="flex flex-col gap-4 overflow-y-auto pr-2">
        
        <div className="flex flex-col gap-0 shrink-0 rounded-2xl border border-line-subtle bg-surface shadow-sm overflow-hidden">
          <div className="p-5">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 flex-wrap">
                  <span className="rounded-md bg-brand/10 px-2.5 py-1 text-xs font-bold text-brand uppercase tracking-wider">
                    {internalTicketStatusLabelFor(locale, ticket)}
                  </span>
                  <span className="text-xs font-mono font-medium text-content-muted">{ticket.referenceNumber || ticket.id}</span>
                  <TicketStopwatch ticket={ticket} locale={locale} variant="badge" />
                </div>
                <h2 className="text-2xl font-black text-content-strong">{ticket.title}</h2>
              </div>
              <div className="flex flex-wrap items-start justify-end gap-2">
                <TicketReminderButton ticketId={ticket.id} locale={locale} />
                <TicketActionButtons ticket={ticket} options={options} principal={principal} locale={locale} />
              </div>
            </div>
            <div className="prose prose-sm max-w-none text-content-strong leading-relaxed bg-surface-canvas/30 p-4 rounded-xl border border-line-subtle">
              <p>{ticket.description || 'No description provided.'}</p>
            </div>
            <TicketStatusExplanation locale={locale} ticket={ticket} />
            {ticket.attachments && ticket.attachments.length > 0 && (
              <div className="mt-4 flex flex-col gap-2">
                <span className="text-sm font-bold text-content-strong flex items-center gap-1.5"><Paperclip className="size-4" /> Attachments</span>
                <div className="flex flex-wrap gap-2">
                  {ticket.attachments.map((att: any) => (
                    <a 
                      key={att.id} 
                      href={`/api/internal-tickets/${ticket.id}/attachments/${att.id}/download?redirect=1`}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={att.fileName && att.fileName.includes('.') ? att.fileName : `${att.fileName || 'image'}${att.contentType?.includes('png') ? '.png' : att.contentType?.includes('webp') ? '.webp' : '.jpg'}`}
                      className="flex items-center gap-2 rounded-xl border border-line-subtle bg-surface-canvas p-2 px-3 shadow-sm hover:bg-surface-raised hover:border-brand/30 transition-colors group"
                    >
                      <div className="grid size-8 place-items-center rounded-lg bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white transition-colors">
                        <Paperclip className="size-4" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-content-strong truncate max-w-[200px]" title={att.fileName}>{att.fileName}</span>
                        <span className="text-[10px] font-medium text-content-muted">{Math.round(att.sizeBytes / 1024)} KB</span>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <TicketDepartmentFields
              ticketId={ticket.id}
              isAr={isAr}
              canEdit={canEditTicketFields(principal, ticket.targetDepartmentId)}
              fields={ticketFieldDefs}
              values={ticket.customFields && typeof ticket.customFields === 'object' && !Array.isArray(ticket.customFields) ? ticket.customFields : {}}
              referenceOptions={referenceOptions}
            />
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-4 gap-y-6 border-t border-line-subtle bg-surface-canvas/20 p-5">
            <div>
              <span className="text-[10px] text-content-muted font-bold uppercase tracking-wider block mb-1">From</span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-content-strong">{ticket.requestedBy?.nameEn || 'Unknown'}</span>
                <span className="text-xs text-content-muted">{ticket.requestedBy?.department?.nameEn || 'N/A'}</span>
                {ticket.requestedBy?.phone && (
                  <span className="text-xs text-content-muted font-mono">{ticket.requestedBy.phone}</span>
                )}
              </div>
            </div>
            <div>
              <span className="text-[10px] text-content-muted font-bold uppercase tracking-wider block mb-1">To</span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-content-strong">{ticket.targetDepartment?.nameEn || 'N/A'}</span>
                <span className="text-xs text-content-muted">{ticket.assignedEmployee?.nameEn ? `Assigned: ${ticket.assignedEmployee.nameEn}` : 'Unassigned'}</span>
                {ticket.assignedEmployee?.phone && (
                  <span className="text-xs text-content-muted font-mono">{ticket.assignedEmployee.phone}</span>
                )}
              </div>
            </div>
            <div>
              <span className="text-[10px] text-content-muted font-bold uppercase tracking-wider block mb-1">Category & Priority</span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-content-strong">{ticket.category?.nameEn || 'General'}</span>
                <span className={`text-xs font-bold ${ticket.priority === 'HIGH' || ticket.priority === 'URGENT' ? 'text-red-600' : ticket.priority === 'LOW' ? 'text-slate-500' : 'text-blue-600'}`}>
                  {ticket.priority || 'NORMAL'} Priority
                </span>
              </div>
            </div>
            <div>
              <span className="text-[10px] text-content-muted font-bold uppercase tracking-wider block mb-1">Timeline</span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-content-strong">{new Date(ticket.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                <span className={`text-xs font-bold ${ticket.dueAt ? 'text-red-600' : 'text-content-muted'}`}>
                  {ticket.dueAt ? `Due: ${new Date(ticket.dueAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}` : 'No Due Date'}
                </span>
              </div>
            </div>
            <div>
              <TicketStopwatch ticket={ticket} locale={locale} variant="card" />
            </div>
          </div>
          
          {ticket.rating && (
            <div className="bg-amber-50/50 border-t border-amber-100 p-5">
              <div className="flex items-center gap-2 mb-2">
                <Star className="size-4 text-amber-500 fill-amber-500" />
                <span className="font-bold text-amber-700 text-sm">Rated {ticket.rating.score} / 5</span>
              </div>
              {ticket.rating.comment && (
                <p className="text-sm text-amber-900 italic border-l-2 border-amber-300 pl-3">"{ticket.rating.comment}"</p>
              )}
            </div>
          )}
        </div>

        {/* Activity Log (Collapsible, closed by default) */}
        <details className="shrink-0 rounded-2xl border border-line-subtle bg-surface shadow-sm overflow-hidden group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-surface-canvas/50 px-4 py-3 text-sm font-semibold text-content-strong outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <History className="size-4 text-brand" />
              {isAr ? 'سجل النشاط' : 'Activity Log'}
              {ticket.activities?.length ? (
                <span className="rounded-md bg-surface-raised px-2 py-0.5 text-xs tabular-nums text-content-muted">
                  {ticket.activities.length}
                </span>
              ) : null}
            </span>
            <ChevronDown className="size-4 shrink-0 text-content-muted transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t border-line-subtle p-4 flex flex-col gap-4">
            {!ticket.activities || ticket.activities.length === 0 ? (
              <p className="text-sm text-content-muted text-center">No activity yet.</p>
            ) : (
              <div className="relative border-l-2 border-line-subtle ml-4 pl-6 pb-2">
                {ticket.activities.map((activity: any, idx: number) => {
                  const isStatusChange = activity.action.startsWith('STATUS_CHANGED') || activity.action === 'WAITING_FOR_RESPONSE' || activity.action === 'REJECTED_NEEDS_WORK' || activity.action === 'CLOSED_NOT_COMPLETED';
                  let actionText = activity.action.replace(/_/g, ' ').toLowerCase();
                  if (activity.action === 'WAITING_FOR_RESPONSE') {
                    actionText = isAr ? 'تم تغيير الحالة إلى: بانتظار الرد' : 'status changed to waiting';
                  } else if (activity.action === 'CLOSED_NOT_COMPLETED') {
                    const closeReason = isAr ? activity.details?.reasonAr || activity.details?.reasonEn : activity.details?.reasonEn || activity.details?.reasonAr;
                    actionText = `${ticketCloseText[isAr ? 'ar' : 'en'].activity}${closeReason ? `: ${closeReason}` : ''}`;
                  } else if (activity.action === 'REJECTED_NEEDS_WORK') {
                    actionText = isAr ? 'تم رفض الحل وإعادته للعمل' : 'resolution rejected and returned for work';
                  } else if (isStatusChange) {
                    const statusCode = activity.action.replace(/^STATUS_CHANGED_?/, '');
                    const localizedStatus = internalTicketStatusLabel(locale, statusCode);
                    actionText = isAr ? `تغيير الحالة إلى: ${localizedStatus}` : `status changed to ${localizedStatus}`;
                  }
                  const actorName = isAr && activity.actor?.nameAr ? activity.actor.nameAr : (activity.actor?.nameEn || activity.actorId);
                  return (
                    <div key={activity.id} className="relative mb-6 last:mb-0">
                      <div className={`absolute -left-[35px] top-0 grid size-6 place-items-center rounded-full border-2 border-surface shadow-sm ${isStatusChange ? 'bg-brand text-white' : 'bg-surface-canvas text-content-muted'}`}>
                        {isStatusChange ? <CheckCircle2 className="size-3.5" /> : <Clock className="size-3.5" />}
                      </div>
                      <div>
                        <p className="text-sm text-content-strong mb-0.5">
                          <span className="font-bold">{actorName}</span> 
                          <span className="text-content-muted ml-1.5">{actionText}</span>
                        </p>
                        <p className="text-[11px] font-medium text-content-muted mb-1.5">
                          {new Date(activity.createdAt).toLocaleString(isAr ? 'ar-JO' : 'en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Amman' })}
                        </p>
                        {activity.details?.reason && (
                          <div className="rounded-md bg-surface-canvas/50 border border-line-subtle p-2 text-xs text-content-strong">
                            <span className="font-semibold text-content-muted me-1">{isAr ? 'السبب:' : 'Reason:'}</span>
                            {isAr ? activity.details.reasonAr || activity.details.reason : activity.details.reasonEn || activity.details.reason}
                          </div>
                        )}
                        {activity.details?.details && (
                          <p className="mt-1 whitespace-pre-wrap rounded-md border border-line-subtle bg-surface-canvas/50 p-2 text-xs text-content-strong">{activity.details.details}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </details>

      </div>
      </div>
    </div>
  );
}
