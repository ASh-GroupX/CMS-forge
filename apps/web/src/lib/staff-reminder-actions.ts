'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_URL || 'http://localhost:3000';

export type ReminderInput = { preset: 'ONE_HOUR' | 'TWO_DAYS' | 'ONE_WEEK' } | { remindAt: string };

async function authHeaders() {
  const cookieStore = await cookies();
  const token = cookieStore.get('cms_staff_session')?.value || '';
  const csrf = cookieStore.get('cms_csrf_token')?.value || '';
  return {
    'Content-Type': 'application/json',
    Cookie: `cms_staff_session=${token}; cms_csrf_token=${csrf}`,
    'x-csrf-token': csrf,
  };
}

async function failureMessage(response: Response, fallback: string) {
  const body = (await response.json().catch(() => ({}))) as { error?: { message?: string }; message?: string };
  return body.error?.message ?? body.message ?? fallback;
}

/** Sets a reminder on a ticket. The server works out the time for presets and checks it is in the future. */
export async function createTicketReminderAction(ticketId: string, input: ReminderInput & { note?: string }) {
  const response = await fetch(`${API_BASE_URL}/internal-tickets/${encodeURIComponent(ticketId)}/reminders`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(input),
    cache: 'no-store',
  });
  if (!response.ok) return { ok: false as const, message: await failureMessage(response, 'Could not set the reminder.') };
  revalidatePath('/reminders');
  return { ok: true as const };
}

export async function completeReminderAction(reminderId: string) {
  return changeReminder(reminderId, 'done');
}

export async function cancelReminderAction(reminderId: string) {
  return changeReminder(reminderId, 'cancel');
}

async function changeReminder(reminderId: string, action: 'done' | 'cancel') {
  const response = await fetch(`${API_BASE_URL}/internal-tickets/reminders/${encodeURIComponent(reminderId)}/${action}`, {
    method: 'POST',
    headers: await authHeaders(),
    cache: 'no-store',
  });
  if (!response.ok) return { ok: false as const, message: await failureMessage(response, 'Could not update the reminder.') };
  revalidatePath('/reminders');
  return { ok: true as const };
}
