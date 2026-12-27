import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SESSION_AUTH_SERVICE, SessionAuthGuard } from '../../core/auth.guard.js';
import { AuditService } from '../../core/audit.service.js';
import { AppExceptionFilter } from '../../core/http-kernel.js';
import { CommunicationGroupsService } from '../communication-groups/communication-groups.service.js';
import { InternalTicketsService } from './internal-tickets.service.js';
import { InternalTicketNotesController } from './internal-ticket-notes.controller.js';

const sender = { userId: 'sender', roleCode: 'ADMIN', branchId: 'branch', departmentId: 'department', permissions: [] };
const ticket = { id: 'ticket', status: 'IN_PROGRESS', requestedById: 'creator', assignedEmployeeId: 'worker', targetDepartmentId: 'department', requestedBy: { departmentId: 'source-department' }, targetDepartment: { branchId: 'branch' } };
function staff(id: string, code = 'INTERNAL_MANAGER', departmentId = 'department', branchId = 'branch') {
  return { id, username: `handle.${id}`, nameEn: `Staff ${id}`, nameAr: `موظف ${id}`, email: `${id}@example.test`, departmentId, branchId, role: { id: code, code, nameEn: code, nameAr: 'دور' }, department: null, branch: null };
}
function setup(record: any = ticket) {
  let committed = false, auditFails = false, notes = 0;
  const activities: any[] = [], audits: any[] = [], queued: any[] = [];
  const groups = new CommunicationGroupsService({ listStaffForBranch: async () => [staff('allowed'), staff('denied', 'INTERNAL_OFFICER'), staff('cross', 'INTERNAL_MANAGER', 'department', 'other-branch'), staff('other', 'INTERNAL_MANAGER', 'other-department'), staff('sender', 'ADMIN')] } as any, {} as any);
  // Group lists are irrelevant to direct user resolution but remain part of the real service boundary.
  (groups as any).repository.listVisible = async () => [];
  const tx = {
    internalTicket: { findUnique: async () => record },
    ticketNote: { create: async ({ data }: any) => { notes++; return { ...data, id: 'note', createdAt: new Date() }; } },
    ticketActivity: { create: async ({ data }: any) => { activities.push(data); } },
  };
  const audit = { record: async (input: any, client: unknown) => { if (input.eventType !== 'SECURITY') assert.equal(client, tx); if (auditFails) throw new Error('Audit unavailable'); audits.push(input); } };
  const service = new InternalTicketsService({ findById: async () => record, transaction: async (work: any) => { committed = false; const result = await work(tx); committed = true; return result; } } as any, {} as any,
    { queueInternal: async (input: any) => { assert.equal(committed, true); queued.push(input); } } as any, groups, audit as any);
  return { service, activities, audits, queued, noteCount: () => notes, failAudit: () => { auditFails = true; } };
}

test('internal ticket mentions resolve usernames, persist snapshots/activity/audit and deliver once per channel after commit', async () => {
  const { service, activities, audits, queued } = setup();
  const targets = await service.mentionTargets('ticket', sender, 'handle.allowed');
  assert.deepEqual(targets.targets.map(({ id }) => id), ['allowed']);
  const note = await service.addNote('ticket', sender.userId, { content: 'Please check @Staff allowed', mentionUserIds: ['allowed', 'allowed', 'sender'] }, sender);
  assert.deepEqual(note.mentions, [{ userId: 'allowed', name: 'Staff allowed', nameAr: 'موظف allowed' }]);
  assert.deepEqual(activities[0].details.mentions, note.mentions);
  assert.equal(activities[0].details.noteId, note.id);
  assert.equal(audits[0].action, 'internal_ticket_note_added');
  assert.deepEqual(queued.map((item) => item.channel ?? 'IN_APP'), ['IN_APP', 'EMAIL']);
  assert.ok(queued.every((item) => item.templateCode === 'internal_ticket.mention' && item.recipientUserId === 'allowed' && item.payload.href === '/internal-tickets/ticket'));
  assert.equal(JSON.stringify(audits).includes('Please check'), false);
});

test('same-department unassigned reader, cross-branch recipient and unrelated department are denied without note writes', async () => {
  for (const id of ['denied', 'cross', 'other']) {
    const { service, queued, noteCount, audits } = setup();
    assert.deepEqual((await service.mentionTargets('ticket', sender, `handle.${id}`)).targets, []);
    await assert.rejects(service.addNote('ticket', 'sender', { content: 'Hi', mentionUserIds: [id] }, sender), { code: 'COLLABORATION_TARGET_FORBIDDEN' });
    assert.equal(noteCount(), 0); assert.deepEqual(queued, []);
    assert.equal(audits[0].eventType, 'SECURITY');
    assert.equal(audits[0].action, 'internal_ticket_collaboration_denied');
  }
});

test('mentioned participants receive no duplicate ordinary note notice', async () => {
  const { service, queued } = setup();
  (service as any).repository.notificationContext = async () => ({ referenceNumber: 'TKT-1', requestedById: 'allowed', assignedEmployeeId: 'allowed', targetDepartment: { users: [{ id: 'allowed' }, { id: 'other-participant' }] } });
  await service.addNote('ticket', 'sender', { content: 'Hi', mentionUserIds: ['allowed'] }, sender);
  assert.equal(queued.filter((item) => item.recipientUserId === 'allowed').length, 2);
  assert.equal(queued.filter((item) => item.templateCode === 'internal_ticket.note_added').length, 1);
  assert.equal(queued.at(-1).recipientUserId, 'other-participant');
});

test('shared departments accept members of any branch, audit the stored requester branch and reject people without ticket access', async () => {
  const { service, audits } = setup({ ...ticket, targetDepartment: { branchId: null }, requestedBy: { departmentId: 'source-department', branchId: 'branch' } });
  const actor = { ...sender, branchId: 'client-cannot-choose-this' };
  assert.deepEqual((await service.mentionTargets('ticket', actor, 'handle.allowed')).targets.map(({ id }) => id), ['allowed']);
  await service.addNote('ticket', 'sender', { content: 'Hi', mentionUserIds: ['allowed'] }, actor);
  assert.equal(audits[0].branchId, 'branch');
  assert.equal((await service.addNote('ticket', 'sender', { content: 'Hi', mentionUserIds: ['cross'] }, actor)).mentions[0]?.userId, 'cross');
  for (const id of ['denied', 'other']) await assert.rejects(service.addNote('ticket', 'sender', { content: 'Hi', mentionUserIds: [id] }, actor), { code: 'COLLABORATION_TARGET_FORBIDDEN' });
});

test('a post-commit delivery queue failure does not report a saved note as failed', async () => {
  const { service, noteCount } = setup();
  (service as any).notificationsService.queueInternal = async () => { throw new Error('Queue unavailable'); };
  const note = await service.addNote('ticket', 'sender', { content: 'Hi', mentionUserIds: ['allowed'] }, sender);
  assert.equal(note.id, 'note'); assert.equal(noteCount(), 1);
});

test('unauthorized note author and invalid targets fail closed; failed audit produces no deliveries', async () => {
  const { service, queued, failAudit } = setup();
  await assert.rejects(service.addNote('ticket', 'spoofed', { content: 'Hi' }, sender), { code: 'RBAC_FORBIDDEN' });
  await assert.rejects(service.addNote('ticket', 'sender', { content: 'Hi', mentionUserIds: 'allowed' as any }, sender), { code: 'VALIDATION_FAILED' });
  failAudit();
  await assert.rejects(service.addNote('ticket', 'sender', { content: 'Hi', mentionUserIds: ['allowed'] }, sender), /Audit unavailable/);
  assert.deepEqual(queued, []);
});

test('mention HTTP endpoints enforce session/CSRF and use server identity for recipient policy and note audit', async () => {
  const { service, audits } = setup();
  class MentionTestModule {}
  Reflect.defineMetadata('design:paramtypes', [InternalTicketsService], InternalTicketNotesController);
  Module({ controllers: [InternalTicketNotesController], providers: [SessionAuthGuard,
    { provide: InternalTicketsService, useValue: service },
    { provide: AuditService, useValue: { record: async () => undefined } },
    { provide: SESSION_AUTH_SERVICE, useValue: { validateStaffSession: async () => sender } },
  ] })(MentionTestModule);
  const app = await NestFactory.create(MentionTestModule, { logger: false, abortOnError: false });
  app.useGlobalFilters(new AppExceptionFilter());
  await app.listen(0, '127.0.0.1');
  const root = `http://127.0.0.1:${app.getHttpServer().address().port}/internal-tickets/ticket`;
  try {
    assert.equal((await fetch(`${root}/mention-targets?q=handle.allowed`)).status, 401);
    const headers = { cookie: 'cms_staff_session=session; cms_csrf_token=csrf', 'content-type': 'application/json' };
    const result = await fetch(`${root}/mention-targets?q=handle.allowed`, { headers });
    assert.equal(result.status, 200); assert.equal((await result.json()).targets[0].id, 'allowed');
    const body = JSON.stringify({ content: 'Hi', mentionUserIds: ['allowed'], userId: 'spoofed', roleCode: 'CUSTOMER_PORTAL' });
    assert.equal((await fetch(`${root}/notes`, { method: 'POST', headers, body })).status, 403);
    const saved = await fetch(`${root}/notes`, { method: 'POST', headers: { ...headers, 'x-csrf-token': 'csrf' }, body });
    assert.equal(saved.status, 201); assert.equal((await saved.json()).authorId, 'sender'); assert.equal(audits[0].actorId, 'sender');
    const denied = await fetch(`${root}/notes`, { method: 'POST', headers: { ...headers, 'x-csrf-token': 'csrf' }, body: JSON.stringify({ content: 'Hi', mentionUserIds: ['denied'] }) });
    assert.equal(denied.status, 403);
  } finally { await app.close(); }
});
