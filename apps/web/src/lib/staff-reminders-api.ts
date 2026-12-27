import { cookies } from 'next/headers';

export type ReminderTicket = { id: string; referenceNumber: string | null; title: string; status: string };
export type StaffReminder = { id: string; remindAt: string; note: string | null; createdAt: string; ticket: ReminderTicket };
export type StaffReminders = { dueCount: number; due: StaffReminder[]; upcoming: StaffReminder[] };

const API_BASE_URL = process.env.API_URL || 'http://localhost:3000';

async function cookieHeaders() {
  const cookieStore = await cookies();
  const token = cookieStore.get('cms_staff_session')?.value || '';
  const csrf = cookieStore.get('cms_csrf_token')?.value || '';
  return {
    Accept: 'application/json',
    Cookie: `cms_staff_session=${token}; cms_csrf_token=${csrf}`,
  };
}

/** Server-side read for the Reminders page. Returns null when the API cannot be reached or refuses. */
export async function getStaffReminders(): Promise<StaffReminders | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/internal-tickets/reminders/mine`, {
      headers: await cookieHeaders(),
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const body = (await response.json()) as Partial<StaffReminders>;
    if (!Array.isArray(body.due) || !Array.isArray(body.upcoming)) return null;
    return { dueCount: body.dueCount ?? body.due.length, due: body.due, upcoming: body.upcoming };
  } catch {
    return null;
  }
}
