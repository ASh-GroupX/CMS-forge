import assert from 'node:assert/strict';
import test from 'node:test';
import { CommunicationGroupsService } from '../communication-groups/communication-groups.service.js';
import { InternalTicketsService } from './internal-tickets.service.js';

// Regression: only ADMIN escaped the branch filter, so staff could not mention the people working the same ticket.
type Person = { id: string; code?: string; departmentId: string; branchId: string | null };
const requester: Person = { id: 'requester', code: 'INTERNAL_OFFICER', departmentId: 'sales', branchId: 'amman' };
const manager: Person = { id: 'manager', departmentId: 'workshop', branchId: 'zarqa' };
const worker: Person = { id: 'worker', code: 'INTERNAL_OFFICER', departmentId: 'workshop', branchId: null };
const idleOfficer: Person = { id: 'idle', code: 'INTERNAL_OFFICER', departmentId: 'workshop', branchId: 'amman' };
const outsider: Person = { id: 'outsider', departmentId: 'finance', branchId: 'amman' };

function record(person: Person) {
  const code = person.code ?? 'INTERNAL_MANAGER';
  return { id: person.id, username: `user.${person.id}`, nameEn: `Staff ${person.id}`, nameAr: `موظف ${person.id}`, email: null, departmentId: person.departmentId, branchId: person.branchId, role: { id: code, code, nameEn: code, nameAr: code }, department: null, branch: null };
}
function principal(person: Person) { return { userId: person.id, roleCode: person.code ?? 'INTERNAL_MANAGER', branchId: person.branchId, departmentId: person.departmentId, permissions: [] }; }
function ticketFrom(from: Person, targetBranchId: string | null = null) {
  return { id: 'ticket', referenceNumber: 'TKT-1', status: 'IN_PROGRESS', requestedById: from.id, assignedEmployeeId: worker.id, targetDepartmentId: 'workshop', requestedBy: { departmentId: from.departmentId, branchId: from.branchId }, targetDepartment: { branchId: targetBranchId } };
}
function setup(ticket: ReturnType<typeof ticketFrom>, people: Person[] = [requester, manager, worker, idleOfficer, outsider]) {
  const audits: any[] = [], queued: any[] = []; let notes = 0;
  // Mirrors the repository: a branch narrows the directory to that branch plus ADMIN; null lists all active staff.
  const directory = { listVisible: async () => [], listStaffForBranch: async (branchId: string | null) => people.map(record).filter((item) => !branchId || item.branchId === branchId || item.role.code === 'ADMIN') };
  const tx = {
    internalTicket: { findUnique: async () => ticket },
    ticketNote: { create: async ({ data }: any) => { notes++; return { ...data, id: 'note', createdAt: new Date() }; } },
    ticketActivity: { create: async () => undefined },
  };
  const service = new InternalTicketsService({ findById: async () => ticket, transaction: async (work: any) => work(tx) } as any, {} as any,
    { queueInternal: async (input: any) => { queued.push(input); } } as any, new CommunicationGroupsService(directory as any, {} as any), { record: async (input: any) => { audits.push(input); } } as any);
  const search = async (as: Person, query = 'staff') => (await service.mentionTargets('ticket', principal(as), query)).targets.map(({ id }) => id).sort();
  const mention = (as: Person, ids: string[]) => service.addNote('ticket', as.id, { content: 'Please check', mentionUserIds: ids }, principal(as));
  return { search, mention, audits, queued, noteCount: () => notes };
}

test('non-admin requester mentions shared-department staff in another branch or with no branch', async () => {
  const { search, mention, queued } = setup(ticketFrom(requester));
  assert.deepEqual(await search(requester), ['manager', 'worker']);
  const note = await mention(requester, ['manager', 'worker']);
  assert.deepEqual(note.mentions.map(({ userId }) => userId), ['manager', 'worker']);
  assert.deepEqual(queued.map((item) => item.recipientUserId), ['manager', 'worker']);
});

test('receiving staff mention a requester from another branch when their department belongs to a branch', async () => {
  const { search, mention } = setup(ticketFrom(requester, 'zarqa'));
  assert.deepEqual(await search(manager), ['requester', 'worker']);
  assert.equal((await mention(manager, ['requester'])).mentions[0]?.userId, 'requester');
});

test('mentions work on a ticket whose requester and department have no branch', async () => {
  const central: Person = { ...requester, branchId: null };
  const { search, mention, audits } = setup(ticketFrom(central), [central, manager, worker]);
  assert.deepEqual(await search(central), ['manager', 'worker']);
  await mention(central, ['worker']);
  assert.equal(audits[0].action, 'internal_ticket_note_added');
  assert.equal(audits[0].branchId, null);
});

test('people who cannot open the ticket stay hidden and are rejected before the note is saved', async () => {
  for (const id of ['idle', 'outsider']) {
    const { search, mention, audits, noteCount } = setup(ticketFrom(requester));
    assert.deepEqual(await search(requester, `user.${id}`), []);
    await assert.rejects(mention(requester, [id]), { code: 'COLLABORATION_TARGET_FORBIDDEN' });
    assert.equal(noteCount(), 0);
    assert.equal(audits[0].action, 'internal_ticket_collaboration_denied');
  }
});

test('staff who cannot open the ticket cannot search for or mention anyone on it', async () => {
  const { search, mention } = setup(ticketFrom(requester));
  await assert.rejects(search(outsider), { code: 'RBAC_FORBIDDEN' });
  await assert.rejects(mention(outsider, ['worker']), { code: 'COLLABORATION_TARGET_FORBIDDEN' });
});

test('many similar names outside the ticket do not push the eligible person off the list', async () => {
  const crowd = Array.from({ length: 30 }, (_, index): Person => ({ id: `a${index}`, departmentId: 'finance', branchId: 'amman' }));
  const { search } = setup(ticketFrom(requester), [requester, ...crowd, worker]);
  assert.deepEqual(await search(requester), ['worker']);
});
