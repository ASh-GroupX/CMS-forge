import assert from 'node:assert/strict';
import test from 'node:test';
import { createComplaintComment } from '../../src/modules/complaints/complaint-collaboration.js';
import { queueCollaboration } from '../../src/modules/notifications/notifications.collaboration.js';

function setup() {
  const events: string[] = [], queued: any[] = [];
  const recipient = { userId: 'recipient', email: 'recipient@example.test', nameEn: 'Recipient', nameAr: 'مستلم', source: 'USER', sourceId: 'recipient', sourceLabel: 'Recipient' };
  const transactionClient = {};
  const deps = {
    repository: {
      findDetail: async () => ({ id: 'ticket', branchId: 'branch', createdById: 'recipient', subject: 'Ticket subject', referenceNumber: 'CMP-1' }),
      transaction: async (work: (client: unknown) => Promise<unknown>) => { events.push('transaction'); const result = await work(transactionClient); events.push('commit'); return result; },
      createComment: async (data: any, client: unknown) => { assert.equal(client, transactionClient); assert.deepEqual(data.mentions, [{ recipientUserId: 'recipient', source: 'USER', sourceId: 'recipient', sourceLabel: 'Recipient' }]); events.push('comment'); return { ...data, id: 'note', createdAt: new Date(), mentions: [{ recipientUserId: 'recipient', source: 'USER', sourceLabel: 'Recipient', recipientUser: recipient }] }; },
      listWatchers: async () => [],
    },
    groups: {
      resolveMentions: async (actor: any, branch: string) => { assert.equal(actor.userId, 'sender'); assert.equal(branch, 'branch'); return [recipient]; },
      assertAudience: (count: number) => assert.equal(count, 1),
    },
    audit: { record: async (_input: unknown, client: unknown) => { assert.equal(client, transactionClient); events.push('audit'); } },
    notifications: {
      queueCollaboration: async (input: any) => { assert.equal(events.at(-1), 'commit'); await queueCollaboration({ queueInternal: async (item: any) => { queued.push(item); return {} as never; } }, {} as never, input); },
      queueInternal: async (item: unknown) => { queued.push(item); },
    },
  };
  return { deps, queued, events };
}

const input = { complaintId: 'ticket', body: 'Please check @Recipient', visibility: 'INTERNAL', actorId: 'sender', actorRole: 'CR_OFFICER', actorBranchId: 'branch', mentionTargets: [{ type: 'USER', id: 'recipient' }] } as const;

test('working note atomically saves mention and audit, then notifies the mentioned creator once per channel with ticket link', async () => {
  const { deps, queued, events } = setup();
  const result = await createComplaintComment(deps as never, { ...input, mentionTargets: [...input.mentionTargets] });
  assert.deepEqual(events, ['transaction', 'comment', 'audit', 'commit']);
  assert.equal(result.mentions?.[0]?.userId, 'recipient');
  assert.deepEqual(queued.map((item) => item.channel ?? 'IN_APP'), ['IN_APP', 'EMAIL']);
  for (const item of queued) {
    assert.equal(item.templateCode, 'collaboration.complaint.mention');
    assert.equal(item.recipientUserId, 'recipient');
    assert.equal(item.payload.href, '/complaints/ticket?tab=communication');
  }
});

test('a denied mention creates no comment, audit, or notification', async () => {
  const { deps, queued, events } = setup();
  deps.groups.resolveMentions = async () => { throw Object.assign(new Error('Denied'), { code: 'COLLABORATION_TARGET_FORBIDDEN' }); };
  await assert.rejects(createComplaintComment(deps as never, { ...input, mentionTargets: [...input.mentionTargets] }), { code: 'COLLABORATION_TARGET_FORBIDDEN' });
  assert.deepEqual(events, []); assert.deepEqual(queued, []);
});

test('public comments cannot carry staff mention data', async () => {
  const { deps, queued, events } = setup();
  await assert.rejects(createComplaintComment(deps as never, { ...input, visibility: 'PUBLIC', mentionTargets: [...input.mentionTargets] }), { code: 'VALIDATION_FAILED' });
  assert.deepEqual(events, []); assert.deepEqual(queued, []);
});

test('failed comment audit rolls back before mention delivery', async () => {
  const { deps, queued, events } = setup();
  deps.audit.record = async () => { throw new Error('Audit failed'); };
  await assert.rejects(createComplaintComment(deps as never, { ...input, mentionTargets: [...input.mentionTargets] }), /Audit failed/);
  assert.equal(events.includes('commit'), false); assert.deepEqual(queued, []);
});
