import assert from 'node:assert/strict';
import test from 'node:test';
import { requestTicketMentionTargets, requestTicketNote } from '../../../../packages/contracts/src/internal-ticket-notes-client';

test('typed internal note client sends mention IDs and forwards session/CSRF headers to encoded ticket route', async () => {
  const input = { content: 'Please check @Name', mentionUserIds: ['recipient'], attachments: [] };
  const headers = { cookie: 'cms_staff_session=session; cms_csrf_token=csrf', 'x-csrf-token': 'csrf', 'content-type': 'application/json' };
  const result = await requestTicketNote('ticket/1', input, { apiUrl: 'http://localhost:3000', headers, fetchImpl: (async (url, init) => {
    assert.equal(String(url), 'http://localhost:3000/internal-tickets/ticket%2F1/notes');
    assert.deepEqual(init?.headers, headers);
    assert.equal(init?.cache, 'no-store'); assert.equal(init?.method, 'POST');
    assert.deepEqual(JSON.parse(init!.body as string), input);
    return Response.json({ id: 'note', ticketId: 'ticket/1', authorId: 'sender', content: input.content, createdAt: '2026-12-03T00:00:00Z', mentions: [{ userId: 'recipient', name: 'Name', nameAr: 'اسم' }] }, { status: 201 });
  }) as typeof fetch });
  assert.equal(result.ok, true);
});

test('typed note errors return stable codes without returning server text or credentials', async () => {
  const result = await requestTicketNote('ticket', { content: 'Draft' }, { apiUrl: 'http://localhost:3000', headers: {}, fetchImpl: (async () => Response.json({ error: { code: 'COLLABORATION_TARGET_FORBIDDEN', message: 'Private server details' } }, { status: 403 })) as typeof fetch });
  assert.deepEqual(result, { ok: false, error: 'COLLABORATION_TARGET_FORBIDDEN' });
});

test('username search is encoded, session-bound and reports unavailable service as no result', async () => {
  const result = await requestTicketMentionTargets('ticket', 'waleed.staff', { apiUrl: 'http://localhost:3000', headers: { cookie: 'cms_staff_session=session' }, fetchImpl: (async (url, init) => {
    assert.equal(new URL(String(url)).searchParams.get('q'), 'waleed.staff');
    assert.equal((init?.headers as { cookie: string }).cookie, 'cms_staff_session=session');
    return Response.json({}, { status: 503 });
  }) as typeof fetch });
  assert.equal(result, null);
});
