import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SESSION_AUTH_SERVICE, SessionAuthGuard } from '../../core/auth.guard.js';
import { AppException, AppExceptionFilter } from '../../core/http-kernel.js';
import { AuditService } from '../../core/audit.service.js';
import { CsrfGuard } from '../../core/csrf.guard.js';
import { InternalTicketFieldsController } from './internal-ticket-fields.controller.js';
import { InternalTicketsService } from './internal-tickets.service.js';
import { canEditTicketFields, loadReferenceOptions, resolveReferenceValues, updateTicketFieldValues } from './internal-ticket-field-values.js';

const CARE = 'dept-care';
const cars = [{ id: 'car-sunny', brand: 'Nissan', nameEn: 'Sunny', nameAr: 'صني' }, { id: 'car-kicks', brand: 'Nissan', nameEn: 'Kicks', nameAr: 'كيكس' }];
const causes = [{ id: 'rc-parts', nameEn: 'Parts delay', nameAr: 'تأخر القطع' }];
const field = (id: string, fieldType: string, extra: Record<string, unknown> = {}) => ({ id, nameEn: id, nameAr: id, fieldType, options: [], isRequired: false, phoneDuplicateCheck: false, isActive: true, departmentId: CARE, ...extra });
const fields = [field('car', 'CAR_MODEL'), field('cause', 'ROOT_CAUSE'), field('phone', 'TEXT', { phoneDuplicateCheck: true }),
  field('channel', 'DROPDOWN', { options: ['Call', 'Visit'] }), field('notes', 'TEXTAREA'), field('km', 'NUMBER')];
const manager = { userId: 'mgr-1', roleCode: 'CUSTOM_MANAGER', departmentId: CARE, permissions: ['TICKET_VIEW_DEPARTMENT'] };
const officer = { userId: 'off-1', roleCode: 'INTERNAL_OFFICER', departmentId: CARE, permissions: [] as string[] };

function fakeTx(ticket: any = { id: 't-1', targetDepartmentId: CARE, customFields: { phone: '+962790000000', notes: 'from officer' } }, phoneOwners: Record<string, string[]> = {}) {
  const writes = { updates: [] as any[], activities: [] as any[], audits: [] as any[], phones: [] as any[], carQueries: [] as any[], causeQueries: [] as any[] };
  const tx: any = {
    serviceCarModel: { findMany: async (query: any) => { writes.carQueries.push(query); return cars; } },
    complaintRootCause: { findMany: async (query: any) => { writes.causeQueries.push(query); return causes; } },
    internalTicket: {
      findUnique: async ({ where }: any) => (where.id === ticket?.id ? ticket : null),
      update: async ({ data }: any) => { writes.updates.push(data); return { id: ticket.id, customFields: data.customFields }; },
    },
    departmentTicketCustomField: { findMany: async ({ where }: any) => fields.filter(item => item.departmentId === where.departmentId && item.isActive) },
    ticketActivity: { create: async ({ data }: any) => { writes.activities.push(data); } },
    auditLog: { create: async ({ data }: any) => { writes.audits.push(data); } },
    $queryRaw: async () => [{ locked: 1 }],
    ticketCustomerPhone: {
      findMany: async ({ where }: any) => (phoneOwners[where.phone] ?? []).map(id => ({ ticket: { id, referenceNumber: id, title: 'Earlier', status: 'NEW' } })),
      upsert: async (input: any) => { writes.phones.push(['upsert', input.create.phone]); },
      deleteMany: async () => { writes.phones.push(['delete']); },
    },
  };
  return { tx, writes };
}
const rejectsWith = (code: string) => (error: any) => error instanceof AppException && error.code === code;

test('reference lists read only active CRM cars and root causes, and only when a field needs them', async () => {
  const { tx, writes } = fakeTx();
  assert.deepEqual(await loadReferenceOptions(tx, [{ fieldType: 'TEXT' }]), { carModels: [], rootCauses: [] });
  assert.equal(writes.carQueries.length + writes.causeQueries.length, 0);
  const options = await loadReferenceOptions(tx, [{ fieldType: 'CAR_MODEL' }, { fieldType: 'ROOT_CAUSE' }]);
  assert.equal(options.carModels.length, 2);
  assert.equal(writes.carQueries[0].where.isActive, true);
  assert.equal(writes.causeQueries[0].where.isActive, true);
});

test('ticket creation stores car and root cause as readable snapshots, drops empty optional choices and rejects unknown ids', async () => {
  const { tx } = fakeTx();
  const resolved = await resolveReferenceValues(tx, fields, { car: 'car-sunny', cause: 'rc-parts', notes: 'hello' });
  assert.deepEqual(resolved.car, cars[0]);
  assert.deepEqual(resolved.cause, causes[0]);
  assert.equal(resolved.notes, 'hello');
  const empty = await resolveReferenceValues(tx, fields, { car: '', cause: null });
  assert.ok(!('car' in empty) && !('cause' in empty));
  await assert.rejects(resolveReferenceValues(tx, fields, { car: 'car-made-up' }), rejectsWith('VALIDATION_FAILED'));
  await assert.rejects(resolveReferenceValues(tx, fields, { cause: { id: 'rc-other' } }), rejectsWith('VALIDATION_FAILED'));
});

test('receiving department manager can fill in car and root cause on a ticket created by someone else', async () => {
  const { tx, writes } = fakeTx();
  const result = await updateTicketFieldValues(tx, manager, 't-1', { car: 'car-kicks', cause: 'rc-parts', channel: 'Call', km: '12000' });
  assert.equal(result.changed, 4);
  const saved = writes.updates[0].customFields;
  assert.deepEqual(saved.car, cars[1]);
  assert.deepEqual(saved.cause, causes[0]);
  assert.equal(saved.km, 12000);
  assert.equal(saved.phone, '+962790000000', 'phone value is untouched when not submitted');
  assert.equal(saved.notes, 'from officer', 'fields not submitted are untouched');
  assert.equal(writes.activities[0].action, 'CUSTOM_FIELDS_UPDATED');
  assert.equal(writes.activities[0].actorId, 'mgr-1');
  assert.equal(writes.audits[0].action, 'internal_ticket_fields_update');
  assert.deepEqual(writes.audits[0].metadata.fieldIds.sort(), ['car', 'cause', 'channel', 'km']);
});

test('manager can add or correct the customer phone number and the phone lookup stays in step', async () => {
  const { tx, writes } = fakeTx();
  const result = await updateTicketFieldValues(tx, manager, 't-1', { phone: '0791401860' });
  assert.equal(result.changed, 1);
  assert.equal(writes.updates[0].customFields.phone, '+962791401860');
  assert.deepEqual(writes.phones, [['upsert', '+962791401860']]);
  const cleared = fakeTx();
  await updateTicketFieldValues(cleared.tx, manager, 't-1', { phone: '' });
  assert.ok(!('phone' in cleared.writes.updates[0].customFields));
  assert.deepEqual(cleared.writes.phones, [['delete']]);
});

test('editing to a number that is already on another ticket asks for the same different-problem confirmation as creation', async () => {
  const owners = { '+962791401860': ['t-earlier'] };
  const blocked = fakeTx(undefined, owners);
  await assert.rejects(updateTicketFieldValues(blocked.tx, manager, 't-1', { phone: '0791401860' }), rejectsWith('DUPLICATE_CUSTOMER_PHONE'));
  assert.equal(blocked.writes.updates.length + blocked.writes.phones.length, 0);
  const confirmed = fakeTx(undefined, owners);
  assert.equal((await updateTicketFieldValues(confirmed.tx, manager, 't-1', { phone: '0791401860' }, ['phone'])).changed, 1);
  assert.deepEqual(confirmed.writes.activities[0].details.acknowledgedPhoneFields, ['phone']);
  const ownTicket = fakeTx(undefined, { '+962791401860': ['t-1'] });
  assert.equal((await updateTicketFieldValues(ownTicket.tx, manager, 't-1', { phone: '0791401860' })).changed, 1, 'the ticket itself is not a duplicate');
});

test('manager can clear optional details and an unchanged save writes nothing', async () => {
  const { tx, writes } = fakeTx({ id: 't-1', targetDepartmentId: CARE, customFields: { car: cars[0], notes: 'x' } });
  const result = await updateTicketFieldValues(tx, manager, 't-1', { car: null, notes: '' });
  assert.equal(result.changed, 2);
  assert.deepEqual(writes.updates[0].customFields, {});
  const again = fakeTx({ id: 't-1', targetDepartmentId: CARE, customFields: { car: cars[0] } });
  assert.equal((await updateTicketFieldValues(again.tx, manager, 't-1', { car: 'car-sunny' })).changed, 0);
  assert.equal(again.writes.updates.length + again.writes.activities.length + again.writes.audits.length, 0);
});

test('officers, other-department managers and unknown tickets are denied; admins are allowed', async () => {
  await assert.rejects(updateTicketFieldValues(fakeTx().tx, officer, 't-1', { car: 'car-kicks' }), rejectsWith('RBAC_FORBIDDEN'));
  await assert.rejects(updateTicketFieldValues(fakeTx().tx, { ...manager, departmentId: 'dept-sales' }, 't-1', { car: 'car-kicks' }), rejectsWith('RBAC_FORBIDDEN'));
  await assert.rejects(updateTicketFieldValues(fakeTx().tx, manager, 'missing', { car: 'car-kicks' }), rejectsWith('TICKET_NOT_FOUND'));
  const admin = fakeTx();
  assert.equal((await updateTicketFieldValues(admin.tx, { userId: 'admin', roleCode: 'ADMIN', departmentId: null }, 't-1', { cause: 'rc-parts' })).changed, 1);
  assert.equal(canEditTicketFields({ userId: 'x', roleCode: 'CUSTOM', departmentId: null, permissions: ['TICKET_VIEW_DEPARTMENT'] }, { targetDepartmentId: CARE }), false);
});

test('edits are validated: bad phone numbers, unknown fields, list values, required fields and bad payloads rejected', async () => {
  const cases: Array<[unknown, string]> = [
    [{ phone: '0710000000' }, 'VALIDATION_FAILED'], [{ someoneElsesField: 'x' }, 'VALIDATION_FAILED'],
    [{ channel: 'Email' }, 'VALIDATION_FAILED'], [{ car: 'car-made-up' }, 'VALIDATION_FAILED'],
    [{ km: 'lots' }, 'VALIDATION_FAILED'], [['car'], 'VALIDATION_FAILED'], [null, 'VALIDATION_FAILED'],
  ];
  for (const [input, code] of cases) {
    const { tx, writes } = fakeTx();
    await assert.rejects(updateTicketFieldValues(tx, manager, 't-1', input), rejectsWith(code), JSON.stringify(input));
    assert.equal(writes.updates.length, 0);
  }
  const required = fields.find(item => item.id === 'notes')!;
  required.isRequired = true;
  try { await assert.rejects(updateTicketFieldValues(fakeTx().tx, manager, 't-1', { notes: '  ' }), rejectsWith('VALIDATION_FAILED')); }
  finally { required.isRequired = false; }
});

test('HTTP edit route requires a session and CSRF token and ignores role or department sent by the client', async () => {
  const { tx, writes } = fakeTx();
  const service = new InternalTicketsService({ transaction: async (work: any) => work(tx) } as any, null as any);
  const principals: Record<string, any> = { 'officer-session': officer, 'manager-session': manager };
  class FieldsTestModule {}
  Reflect.defineMetadata('design:paramtypes', [InternalTicketsService], InternalTicketFieldsController);
  Reflect.defineMetadata('design:paramtypes', [AuditService], CsrfGuard);
  Module({ controllers: [InternalTicketFieldsController], providers: [SessionAuthGuard, CsrfGuard,
    { provide: InternalTicketsService, useValue: service },
    { provide: AuditService, useValue: { record: async () => undefined } },
    { provide: SESSION_AUTH_SERVICE, useValue: { validateStaffSession: async (token: string) => {
      if (!principals[token]) throw new AppException('AUTH_INVALID_CREDENTIALS', 'Invalid credentials', 401);
      return principals[token];
    } } },
  ] })(FieldsTestModule);
  const app = await NestFactory.create(FieldsTestModule, { logger: false });
  app.useGlobalFilters(new AppExceptionFilter());
  await app.listen(0, '127.0.0.1');
  const url = `http://127.0.0.1:${app.getHttpServer().address().port}/internal-tickets/t-1/custom-fields`;
  const send = (session: string | null, csrf: string | null, body: unknown) => fetch(url, { method: 'PUT', body: JSON.stringify(body), headers: {
    'content-type': 'application/json', cookie: [session && `cms_staff_session=${session}`, csrf && `cms_csrf_token=${csrf}`].filter(Boolean).join('; '),
    ...(csrf ? { 'x-csrf-token': csrf } : {}) } });
  const csrf = 'a'.repeat(64);
  try {
    assert.equal((await send(null, csrf, { values: { car: 'car-kicks' } })).status, 401);
    assert.equal((await send('manager-session', null, { values: { car: 'car-kicks' } })).status, 403);
    const spoofed = await send('officer-session', csrf, { values: { car: 'car-kicks' }, roleCode: 'ADMIN', departmentId: CARE, permissions: ['TICKET_VIEW_DEPARTMENT'] });
    assert.equal(spoofed.status, 403);
    assert.equal(writes.updates.length, 0);
    const allowed = await send('manager-session', csrf, { values: { car: 'car-kicks', cause: 'rc-parts' } });
    assert.equal(allowed.status, 200);
    assert.equal((await allowed.json()).changed, 2);
    assert.equal((await send('manager-session', csrf, { values: { phone: '0710000000' } })).status, 400);
  } finally { await app.close(); }
});
