'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';

const API_BASE_URL = process.env.API_URL || 'http://localhost:3000';

/** Saves department field values (car, root cause, ...) on an existing ticket; the API decides who may edit. */
export async function updateTicketFieldValues(ticketId: string, values: Record<string, string | number | null>, acknowledgedPhoneFields: string[] = []): Promise<{ success: boolean; error?: string; code?: string }> {
  const store = await cookies();
  const session = store.get('cms_staff_session')?.value ?? '';
  const csrf = store.get('cms_csrf_token')?.value ?? '';
  try {
    const res = await fetch(`${API_BASE_URL}/internal-tickets/${encodeURIComponent(ticketId)}/custom-fields`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: `cms_staff_session=${session}; cms_csrf_token=${csrf}`, 'x-csrf-token': csrf },
      body: JSON.stringify({ values, acknowledgedPhoneFields }),
      cache: 'no-store',
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { success: false, error: body.error?.message ?? body.message, code: body.error?.code ?? body.code };
    }
    revalidatePath(`/internal-tickets/${ticketId}`);
    return { success: true };
  } catch {
    return { success: false };
  }
}
