import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';
import { compileTailwind } from './web-browser-check.mjs';
import { WorkingNoteFixture } from '../apps/web/test/browser/working-note-mentions.fixture.tsx';
import { workingNotesText } from '../apps/web/src/i18n/staff-working-notes.ts';
import { notificationCenterText } from '../apps/web/src/i18n/staff-notification-center.ts';
import { complaintDetailText } from '../apps/web/src/i18n/staff-complaint-detail.ts';

const webRequire = createRequire(new URL('../apps/web/package.json', import.meta.url));
const { renderToString } = webRequire('react-dom/server');
const React = webRequire('react');
const { AppRouterContext } = webRequire('next/dist/shared/lib/app-router-context.shared-runtime.js');
const { build } = createRequire(realpathSync('node_modules/tsx/package.json'))('esbuild');
const output = resolve('coverage/working-note-mentions');
mkdirSync(output, { recursive: true });
compileTailwind(output);
await build({ entryPoints: ['apps/web/test/browser/working-note-mentions.fixture.tsx'], bundle: true, platform: 'browser', outfile: `${output}/fixture.js`, jsx: 'automatic', tsconfig: 'apps/web/tsconfig.json', define: { 'process.env.NODE_ENV': '"development"' }, plugins: [{ name: 'server-action-doubles', setup(builder) {
  builder.onResolve({ filter: /^next\/navigation$/ }, args => ({ path: args.path, namespace: 'navigation' }));
  builder.onLoad({ filter: /.*/, namespace: 'navigation' }, () => ({ loader: 'js', contents: 'export function useRouter(){return {refresh(){location.reload()}}}' }));
  builder.onResolve({ filter: /staff-internal-tickets-actions$/ }, args => ({ path: args.path, namespace: 'actions' }));
  builder.onLoad({ filter: /.*/, namespace: 'actions' }, () => ({ loader: 'js', contents: `
    export async function getTicketMentionTargets(id,q){const res=await fetch('/api/complaints/'+id+'/communication-targets?q='+encodeURIComponent(q));return res.ok?res.json():null;}
    export async function addTicketNote(id,content,attachments,mentionUserIds){const res=await fetch('/api/internal-tickets/'+id+'/notes',{method:'POST',body:JSON.stringify({content,attachments,mentionUserIds})});const body=await res.json();return res.ok?{ok:true,note:body.comment}:{ok:false,error:body.error.code};}
  ` }));
} }] });
let comments = [];
const server = createServer((req, res) => {
  if (req.url === '/fixture.js' || req.url === '/proof.css') {
    res.setHeader('Content-Type', req.url.endsWith('.js') ? 'text/javascript' : 'text/css');
    return res.end(readFileSync(`${output}${req.url}`));
  }
  const locale = req.url?.includes('ar') ? 'ar' : 'en';
  const props = { locale, comments, internal: req.url?.includes('internal=1') ?? false };
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(`<!doctype html><html lang="${locale}"><head><title>Working Notes</title><link rel="stylesheet" href="/proof.css"></head><body><div id="root">${renderToString(React.createElement(AppRouterContext.Provider, { value: { refresh() {} } }, React.createElement(WorkingNoteFixture, props)))}</div><script id="fixture-data" type="application/json">${JSON.stringify(props).replaceAll('<', '\\u003c')}</script><script src="/fixture.js"></script></body></html>`);
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch({ headless: true });
try {
  for (const internal of [false, true]) for (const locale of ['en', 'ar']) {
    comments = [];
    const context = await browser.newContext({ viewport: { width: locale === 'ar' ? 390 : 1280, height: 1000 } });
    const page = await context.newPage();
    const errors = [], submitted = [];
    page.on('pageerror', error => errors.push(error.message));
    let mode = 'ready', postFailure = false;
    await page.route('**/api/complaints/ticket/communication-targets?*', async route => {
      const query = new URL(route.request().url()).searchParams.get('q');
      if (query === 'slow') await new Promise(done => setTimeout(done, 650));
      if (mode === 'error') return route.fulfill({ status: 503, body: '{}' });
      const targets = mode === 'empty' || query === 'slow' ? [] : [
        { id: 'recipient', type: 'USER', label: 'Waleed Staff', labelAr: 'وليد الموظف', recipientCount: 1 },
        { id: 'second', type: 'USER', label: 'Second Staff', labelAr: 'الموظف الثاني', recipientCount: 1 },
      ];
      await route.fulfill({ json: { targets, currentWatchers: [], recipientLimit: 100, confirmationRequiredAbove: 25, capabilities: { canComment: true, canManage: true, canManageWatchers: true } } });
    });
    await page.route(internal ? '**/api/internal-tickets/ticket/notes' : '**/api/complaints/ticket/comments', async route => {
      const body = route.request().postDataJSON(); submitted.push(body);
      if (postFailure) return route.fulfill({ status: 409, json: { error: { code: 'CONFLICT' } } });
      const targets = internal ? body.mentionUserIds.map(id => ({ id })) : body.mentionTargets;
      const comment = { id: `note-${comments.length}`, complaintId: 'ticket', authorId: 'sender', authorName: 'Sender', body: body.body ?? body.content, visibility: body.visibility ?? 'INTERNAL', createdAt: '2026-12-03T09:00:00Z', mentions: targets.map(target => ({ userId: target.id, name: 'Waleed Staff', nameAr: 'وليد الموظف', source: 'USER', sourceLabel: 'Waleed Staff' })) };
      comments.push(comment);
      return route.fulfill({ json: { comment } });
    });
    const t = workingNotesText[locale], detail = complaintDetailText[locale];
    await page.goto(`http://127.0.0.1:${server.address().port}/?${locale}${internal ? '&internal=1' : ''}`);
    const input = page.getByRole('textbox', { name: detail.sections.internalComments });
    await input.fill('@'); await page.getByText(t.shortQuery, { exact: true }).waitFor();
    mode = 'empty'; await input.fill('@nobody'); await page.getByText(t.empty, { exact: true }).waitFor();
    mode = 'error'; await input.fill('@offline'); await page.getByText(t.error, { exact: true }).waitFor();
    mode = 'ready'; await input.fill('@slow'); await page.waitForTimeout(300);
    await input.fill('@waleed.staff'); await page.getByRole('option').first().waitFor();
    await page.waitForTimeout(700); assert.equal(await page.getByRole('option').count(), 2);
    await input.press('ArrowDown'); assert.equal(await page.getByRole('option').nth(1).getAttribute('aria-selected'), 'true');
    await input.press('ArrowUp');
    const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(a11y.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ html, failureSummary }) => ({ html, failureSummary })) })), []);
    await page.screenshot({ path: `${output}/${internal ? 'internal-' : ''}${locale}-picker.png`, fullPage: true });
    await input.press('Enter');
    assert.equal(await page.getByRole('option').count(), 0);
    assert.equal(await input.inputValue(), locale === 'ar' ? '@وليد الموظف ' : '@Waleed Staff ');
    postFailure = true;
    await page.getByRole('button', { name: detail.workflow.submit, exact: true }).click();
    await page.getByText(locale === 'ar' ? 'تغيرت هذه الحالة. أعد تحميلها قبل المحاولة مرة أخرى.' : 'This record changed. Reload it before trying again.', { exact: true }).waitFor();
    assert.equal(internal ? submitted.at(-1).mentionUserIds[0] : submitted.at(-1).mentionTargets[0].id, 'recipient');
    assert.ok((await input.inputValue()).includes('@'));
    // Deleting a selected mention must remove its recipient even if text remains.
    await input.fill('Ordinary note'); postFailure = false;
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: detail.workflow.submit, exact: true }).click()]);
    assert.deepEqual(internal ? submitted.at(-1).mentionUserIds : submitted.at(-1).mentionTargets, []);
    await input.fill('@waleed'); await page.getByRole('option').first().click();
    await input.press('End'); await input.press('Space'); await input.type('@waleed'); await page.getByRole('option').first().waitFor(); await input.press('Enter');
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: detail.workflow.submit, exact: true }).click()]);
    assert.deepEqual(internal ? submitted.at(-1).mentionUserIds : submitted.at(-1).mentionTargets, internal ? ['recipient'] : [{ id: 'recipient', type: 'USER' }]);
    if (!internal) assert.equal(submitted.at(-1).visibility, 'INTERNAL');
    await page.getByLabel(t.selected).waitFor();
    await page.getByText(notificationCenterText[locale].mentioned, { exact: true }).waitFor();
    assert.equal(await page.getByRole('link', { name: notificationCenterText[locale].labels.open, exact: true }).getAttribute('href'), internal ? `/internal-tickets/ticket?locale=${locale}` : `/complaints/ticket?tab=communication&locale=${locale}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
    const savedA11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(savedA11y.violations.map(({ id }) => id), []);
    await page.screenshot({ path: `${output}/${internal ? 'internal-' : ''}${locale}-saved.png`, fullPage: true });
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('Working Notes mentions Passed: EN/AR, name/username query, keyboard, empty/error, stale search, draft retention, removed/deduplicated targets, saved mentions, notification link, WCAG and screenshots. API responses use test doubles.');
} finally { await browser.close(); await new Promise(done => server.close(done)); }
