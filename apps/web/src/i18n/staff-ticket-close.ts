import type { Locale } from './staff-shell';
import { internalTicketStatusLabel } from './domain-labels';

// Closing an internal ticket that ended without success (not completed), with an admin-managed reason.
export const ticketCloseText = {
  en: {
    button: 'Close',
    title: 'Close Ticket Without Completing',
    hint: 'Use this when the work ended without success, for example the request failed. The ticket is closed but not counted as completed.',
    reason: 'Reason for closing',
    choose: 'Select a reason...',
    empty: 'No close reasons configured for this department. An admin can add them in Admin hub, Internal Ticket Settings, Close Reasons.',
    details: 'Additional details (optional)',
    detailsPlaceholder: 'What happened?',
    cancel: 'Cancel',
    submit: 'Close Ticket',
    submitting: 'Closing...',
    success: 'Ticket closed (not completed)',
    failed: 'Could not close the ticket',
    required: 'Choose a reason',
    status: 'Closed – Not Completed',
    explanation: 'Why this ticket was closed without completing',
    activity: 'closed the ticket without completing it',
  },
  ar: {
    button: 'إغلاق',
    title: 'إغلاق التذكرة دون إكمال',
    hint: 'استخدم هذا عندما ينتهي العمل دون نجاح، مثل فشل الطلب. تُغلق التذكرة ولكن لا تُحتسب مكتملة.',
    reason: 'سبب الإغلاق',
    choose: 'اختر سبباً...',
    empty: 'لا توجد أسباب إغلاق محددة لهذا القسم. يمكن للمسؤول إضافتها من مركز الإدارة، إعدادات التذاكر الداخلية، أسباب الإغلاق.',
    details: 'تفاصيل إضافية (اختياري)',
    detailsPlaceholder: 'ماذا حدث؟',
    cancel: 'إلغاء',
    submit: 'إغلاق التذكرة',
    submitting: 'جارٍ الإغلاق...',
    success: 'تم إغلاق التذكرة (غير مكتملة)',
    failed: 'تعذر إغلاق التذكرة',
    required: 'اختر سبباً',
    status: 'مغلقة – غير مكتملة',
    explanation: 'سبب إغلاق التذكرة دون إكمال',
    activity: 'أغلق التذكرة دون إكمالها',
  },
} as const;

type StatusTicket = { status?: string | null; closeReasonId?: string | null } | null | undefined;

/** True when a CLOSED ticket was closed with a close reason instead of being approved as completed. */
export function isClosedNotCompleted(ticket: StatusTicket): boolean {
  return ticket?.status === 'CLOSED' && Boolean(ticket.closeReasonId);
}

/** Status label that tells "closed, not completed" apart from an approved (completed) close. */
export function internalTicketStatusLabelFor(locale: Locale, ticket: StatusTicket): string {
  if (isClosedNotCompleted(ticket)) return ticketCloseText[locale === 'ar' ? 'ar' : 'en'].status;
  return internalTicketStatusLabel(locale, ticket?.status);
}
