import assert from 'node:assert/strict';
import test from 'node:test';
import { closeReasonsFor } from '../../src/lib/ticket-close-reasons';
import { internalTicketStatusLabelFor, isClosedNotCompleted, ticketCloseText } from '../../src/i18n/staff-ticket-close';
import { internalTicketStatusLabel } from '../../src/i18n/domain-labels';

test('only a CLOSED ticket with a close reason reads as closed, not completed', () => {
  assert.equal(isClosedNotCompleted({ status: 'CLOSED', closeReasonId: 'cr-1' }), true);
  assert.equal(isClosedNotCompleted({ status: 'CLOSED', closeReasonId: null }), false);
  assert.equal(isClosedNotCompleted({ status: 'IN_PROGRESS', closeReasonId: 'cr-1' }), false);
  assert.equal(internalTicketStatusLabelFor('en', { status: 'CLOSED', closeReasonId: 'cr-1' }), 'Closed – Not Completed');
  assert.equal(internalTicketStatusLabelFor('ar', { status: 'CLOSED', closeReasonId: 'cr-1' }), 'مغلقة – غير مكتملة');
});

test('approved and open tickets keep exactly the labels they had before', () => {
  for (const locale of ['en', 'ar'] as const) {
    for (const status of ['NEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED']) {
      assert.equal(internalTicketStatusLabelFor(locale, { status }), internalTicketStatusLabel(locale, status));
    }
  }
});

test('close reasons come from the handling department, else the requesting department', () => {
  const reasons = [
    { id: 'a', departmentId: 'service', reasonEn: 'Request failed', reasonAr: 'فشل الطلب' },
    { id: 'b', departmentId: 'care', reasonEn: 'Duplicate', reasonAr: 'مكرر' },
  ];
  assert.deepEqual(closeReasonsFor(reasons, 'service', 'care').map((r) => r.id), ['a']);
  assert.deepEqual(closeReasonsFor(reasons, 'parts', 'care').map((r) => r.id), ['b']);
  assert.deepEqual(closeReasonsFor(undefined, 'service', 'care'), []);
});

test('close copy exists in English and Arabic with the same keys', () => {
  assert.deepEqual(Object.keys(ticketCloseText.ar).sort(), Object.keys(ticketCloseText.en).sort());
});
