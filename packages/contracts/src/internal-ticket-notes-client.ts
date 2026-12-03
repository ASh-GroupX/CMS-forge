// Staff note contract: internalTicketMentionTargets / internalTicketAddNote in OpenAPI.
export type TicketMentionTarget = { id: string; type: 'USER'; label: string; labelAr: string; recipientCount: number; roleCode?: string; roleName?: string; roleNameAr?: string; departmentId?: string | null; departmentName?: string | null; departmentNameAr?: string | null };
export type InternalTicketMentionTargets = { targets: TicketMentionTarget[]; currentWatchers: []; recipientLimit: number; confirmationRequiredAbove: number; capabilities: { canComment: boolean; canManage: boolean; canManageWatchers: boolean } };
export type InternalTicketNoteRequest = { content: string; mentionUserIds?: string[]; attachments?: { fileName: string; contentType: string; sizeBytes: number; contentBase64: string }[] };
export type InternalTicketNoteResponse = { id: string; ticketId: string; authorId: string; content: string; createdAt: string; mentions: { userId: string; name: string; nameAr: string }[] };
type Options = { apiUrl: string; headers: HeadersInit; fetchImpl?: typeof fetch };

export async function requestTicketMentionTargets(id: string, query: string, options: Options): Promise<InternalTicketMentionTargets | null> {
  try {
    const url = new URL(`/internal-tickets/${encodeURIComponent(id)}/mention-targets`, options.apiUrl);
    url.searchParams.set('q', query);
    const response = await (options.fetchImpl ?? fetch)(url, { headers: options.headers, cache: 'no-store' });
    if (!response.ok) return null;
    const body = await response.json() as InternalTicketMentionTargets;
    if (!Array.isArray(body.targets) || !Array.isArray(body.currentWatchers) || !body.capabilities || typeof body.capabilities.canComment !== 'boolean') return null;
    return body;
  } catch { return null; }
}

export async function requestTicketNote(id: string, input: InternalTicketNoteRequest, options: Options): Promise<{ ok: true; note: InternalTicketNoteResponse } | { ok: false; error: string }> {
  try {
    const response = await (options.fetchImpl ?? fetch)(new URL(`/internal-tickets/${encodeURIComponent(id)}/notes`, options.apiUrl), { method: 'POST', headers: options.headers, body: JSON.stringify(input), cache: 'no-store' });
    const body = await response.json();
    if (!response.ok) return { ok: false, error: body.error?.code ?? body.code ?? 'API_ERROR' };
    return { ok: true, note: body as InternalTicketNoteResponse };
  } catch { return { ok: false, error: 'NETWORK_ERROR' }; }
}
