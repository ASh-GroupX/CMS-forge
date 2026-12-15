'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_URL || 'http://localhost:3000';

/** Closes a ticket without completing it, with an admin-managed close reason; the API decides who may close. */
export async function closeTicketNotCompleted(ticketId: string, closeReasonId: string, closeDetails: string): Promise<{ success: boolean; error?: string }> {
  const store = await cookies();
  const session = store.get('cms_staff_session')?.value ?? '';
  const csrf = store.get('cms_csrf_token')?.value ?? '';
  try {
    const res = await fetch(`${API_BASE_URL}/internal-tickets/${encodeURIComponent(ticketId)}/close`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: `cms_staff_session=${session}; cms_csrf_token=${csrf}`, 'x-csrf-token': csrf },
      body: JSON.stringify({ closeReasonId, closeDetails }),
      cache: 'no-store',
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { success: false, error: body.error?.message ?? body.message };
    }
    revalidatePath(`/internal-tickets/${ticketId}`);
    revalidatePath('/internal-tickets', 'layout');
    return { success: true };
  } catch {
    return { success: false };
  }
}
