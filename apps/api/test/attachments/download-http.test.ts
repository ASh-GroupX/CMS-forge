import 'reflect-metadata';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import test, { after, before } from 'node:test';
import { Controller, Get, HttpStatus, Module, Res, type INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AuditService } from '../../src/core/audit.service.ts';
import { SESSION_AUTH_SERVICE } from '../../src/core/auth.guard.ts';
import { AppException, AppExceptionFilter } from '../../src/core/http-kernel.ts';
import { AttachmentsController } from '../../src/modules/attachments/attachments.controller.ts';
import { AttachmentsService } from '../../src/modules/attachments/attachments.service.ts';
import { ComplaintsService } from '../../src/modules/complaints/complaints.service.ts';

// These run through a real HTTP server on purpose: the live outage came from how Nest
// handled the value returned after the file was sent, which direct calls never exercise.
const photo = readFileSync(new URL('./fixtures/colors.jpeg', import.meta.url));
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const metadata = { storageKey: 'attachments/photo', fileName: '20261224_193845.jpg', contentType: 'image/jpeg' };
let stored: { bytes: Buffer; contentType: string } | null = { bytes: photo, contentType: 'image/jpeg' };
let token = '/api/attachments/raw/attachments%2Fphoto';

class LateFailureController {
  fail(response: { send(body: string): void }) {
    response.send('already sent');
    throw new Error('failure after the reply');
  }
}
// Test files are transpiled without decorator syntax, so the decorators are applied as functions.
Controller('late-failure')(LateFailureController);
Get()(LateFailureController.prototype, 'fail', Object.getOwnPropertyDescriptor(LateFailureController.prototype, 'fail')!);
Res()(LateFailureController.prototype, 'fail', 0);

Reflect.defineMetadata('design:paramtypes', [AttachmentsService, ComplaintsService], AttachmentsController);

class DownloadTestModule {}
Module({
  controllers: [AttachmentsController, LateFailureController],
  providers: [
    { provide: AuditService, useValue: { record: async () => undefined } },
    { provide: ComplaintsService, useValue: { getDetail: async () => ({ branchId: 'branch_main' }) } },
    {
      provide: AttachmentsService,
      useValue: {
        prepareStaffDownload: async () => ({ attachmentId: 'att_1', token, expiresAt: new Date(Date.now() + 60_000) }),
        findMetadata: async () => metadata,
        getRawFile: async (key: string) => (key === metadata.storageKey ? stored : null),
      },
    },
    {
      provide: SESSION_AUTH_SERVICE,
      useValue: {
        validateStaffSession: async (session: string) => {
          const permissions = session === 'allowed' ? ['ATTACHMENT_DOWNLOAD'] : session === 'limited' ? [] : null;
          if (!permissions) throw new AppException('AUTH_INVALID_CREDENTIALS', 'Invalid credentials', HttpStatus.UNAUTHORIZED);
          return { userId: 'staff_1', roleCode: 'CR_MANAGER', branchId: 'branch_main', permissions };
        },
      },
    },
  ],
})(DownloadTestModule);

let app: INestApplication;
let base = '';
const uncaught: unknown[] = [];
const onUncaught = (error: unknown) => { uncaught.push(error); };

before(async () => {
  process.on('uncaughtException', onUncaught);
  process.on('unhandledRejection', onUncaught);
  app = await NestFactory.create(DownloadTestModule, { logger: false });
  app.useGlobalFilters(new AppExceptionFilter());
  await app.listen(0, '127.0.0.1');
  base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
});

after(async () => {
  await app.close();
  process.off('uncaughtException', onUncaught);
  process.off('unhandledRejection', onUncaught);
});

const get = (path: string, session?: string) => fetch(`${base}${path}`, {
  redirect: 'manual',
  headers: { connection: 'close', ...(session ? { cookie: `cms_staff_session=${session}` } : {}) },
});
async function assertServerSurvived() {
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.deepEqual(uncaught.splice(0), [], 'the API process would have crashed');
}

test('a staff download sends the exact file and does not crash the API', async () => {
  const response = await get('/complaints/cmp_1/attachments/att_1/download?download=1', 'allowed');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/jpeg');
  assert.match(response.headers.get('content-disposition') ?? '', /^attachment; filename="20261224_193845\.jpg"$/);
  assert.match(response.headers.get('cache-control') ?? '', /no-store/);
  assert.equal(hash(Buffer.from(await response.arrayBuffer())), hash(photo));
  await assertServerSurvived();
});

test('a staff download falls back to the signed storage link without crashing the API', async () => {
  const previous = { stored, token };
  stored = null;
  token = 'https://bucket.s3.eu-central-1.amazonaws.com/attachments/photo?signature=x';
  try {
    const response = await get('/complaints/cmp_1/attachments/att_1/download?download=1', 'allowed');
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), token);
    await assertServerSurvived();
  } finally { ({ stored, token } = previous); }
});

test('the JSON download contract is unchanged', async () => {
  const response = await get('/complaints/cmp_1/attachments/att_1/download', 'allowed');
  assert.equal(response.status, 200);
  const body = await response.json() as { download: { attachmentId: string; token: string } };
  assert.equal(body.download.attachmentId, 'att_1');
  assert.equal(body.download.token, token);
  await assertServerSurvived();
});

test('a staff download is refused without a session or without the download permission', async () => {
  assert.equal((await get('/complaints/cmp_1/attachments/att_1/download?download=1')).status, 401);
  assert.equal((await get('/complaints/cmp_1/attachments/att_1/download?download=1', 'limited')).status, 403);
  await assertServerSurvived();
});

test('an error raised after a reply was sent never takes the API down', async () => {
  const response = await get('/late-failure');
  assert.equal(await response.text(), 'already sent');
  await assertServerSurvived();
  assert.equal((await get('/complaints/cmp_1/attachments/att_1/download', 'allowed')).status, 200);
});
