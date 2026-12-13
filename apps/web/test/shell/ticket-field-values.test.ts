import assert from 'node:assert/strict';
import test from 'node:test';
import { canEditTicketFields, formatTicketFieldValue, toEditableValue, visibleTicketFields } from '../../src/lib/ticket-field-values';
import { ticketReferenceFieldText } from '../../src/i18n/staff-ticket-reference-fields';

const labels = { yes: 'Yes', no: 'No', none: 'Not set' };
const car = { id: 'car-1', brand: 'Nissan', nameEn: 'Sunny', nameAr: 'صني' };

test('car and root cause snapshots display in the reader language and edit by id', () => {
  assert.equal(formatTicketFieldValue(car, false, labels), 'Nissan Sunny');
  assert.equal(formatTicketFieldValue(car, true, labels), 'Nissan صني');
  assert.equal(formatTicketFieldValue({ id: 'rc', nameEn: 'Parts delay', nameAr: 'تأخر القطع' }, true, labels), 'تأخر القطع');
  assert.equal(formatTicketFieldValue(undefined, false, labels), 'Not set');
  assert.equal(formatTicketFieldValue(true, false, labels), 'Yes');
  assert.equal(formatTicketFieldValue('0791401860', false, labels), '0791401860');
  assert.equal(toEditableValue({ fieldType: 'CAR_MODEL' }, car), 'car-1');
  assert.equal(toEditableValue({ fieldType: 'ROOT_CAUSE' }, 'legacy text'), '');
  assert.equal(toEditableValue({ fieldType: 'NUMBER' }, 12), '12');
});

test('retired fields only show when the ticket still holds a value', () => {
  const base = { nameEn: 'x', nameAr: 'x', options: [], isRequired: false } as const;
  const fields = [{ ...base, id: 'a', fieldType: 'CAR_MODEL' as const, isActive: true }, { ...base, id: 'b', fieldType: 'TEXT' as const, isActive: false }, { ...base, id: 'c', fieldType: 'TEXT' as const, isActive: false }];
  assert.deepEqual(visibleTicketFields(fields, { c: 'kept' }).map((field) => field.id), ['a', 'c']);
});

test('edit button only for admins and managers of the receiving department', () => {
  assert.equal(canEditTicketFields({ roleCode: 'ADMIN' }, 'care'), true);
  assert.equal(canEditTicketFields({ roleCode: 'X', departmentId: 'care', permissions: ['TICKET_VIEW_DEPARTMENT'] }, 'care'), true);
  assert.equal(canEditTicketFields({ roleCode: 'X', departmentId: 'sales', permissions: ['TICKET_VIEW_DEPARTMENT'] }, 'care'), false);
  assert.equal(canEditTicketFields({ roleCode: 'INTERNAL_OFFICER', departmentId: 'care', permissions: [] }, 'care'), false);
  assert.equal(canEditTicketFields(null, 'care'), false);
});

test('English and Arabic copy define the same keys', () => {
  assert.deepEqual(Object.keys(ticketReferenceFieldText.ar).sort(), Object.keys(ticketReferenceFieldText.en).sort());
});
