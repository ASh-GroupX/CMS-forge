import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';
import { compileTailwind } from './web-browser-check.mjs';
import { AdminHubFixture } from '../apps/web/test/browser/admin-hub.fixture.tsx';
import { adminHubText } from '../apps/web/src/i18n/staff-admin-hub.ts';

const webRequire = createRequire(new URL('../apps/web/package.json', import.meta.url));
const React = webRequire('react');
const { renderToString } = webRequire('react-dom/server');
const { build } = createRequire(realpathSync('node_modules/tsx/package.json'))('esbuild');
const output = resolve('coverage/admin-hub-browser');
mkdirSync(output, { recursive: true });
compileTailwind(output);
await build({ entryPoints: ['apps/web/test/browser/admin-hub.fixture.tsx'], bundle: true, platform: 'browser', outfile: `${output}/fixture.js`, jsx: 'automatic', tsconfig: 'apps/web/tsconfig.json', define: { 'process.env.NODE_ENV': '"development"' } });
const server = createServer((req, res) => {
  if (req.url === '/fixture.js' || req.url === '/proof.css') {
    res.setHeader('Content-Type', req.url.endsWith('.js') ? 'text/javascript' : 'text/css');
    return res.end(readFileSync(`${output}${req.url}`));
  }
  const params = new URL(req.url, 'http://localhost').searchParams;
  const locale = params.get('locale') === 'ar' ? 'ar' : 'en';
  const restricted = params.has('restricted');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(`<!doctype html><html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}"><head><title>Admin settings proof</title><link rel="stylesheet" href="/proof.css"></head><body><div id="root" data-restricted="${restricted}">${renderToString(React.createElement(AdminHubFixture, { locale, restricted }))}</div><script src="/fixture.js"></script></body></html>`);
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch({ headless: true });
try {
  for (const locale of ['en', 'ar']) for (const width of [1440, 1280, 1024, 768, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const t = adminHubText[locale];
    const base = `http://127.0.0.1:${server.address().port}/?locale=${locale}`;
    await page.goto(base);
    const search = page.getByRole('searchbox', { name: t.search });
    await search.focus();
    assert.equal(await search.evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.activeElement?.tagName === 'A'));
    await search.fill(locale === 'en' ? 'routing' : 'مبررات');
    await page.locator('#admin-tickets').waitFor();
    assert.equal(await page.locator('#admin-crm').count(), 0);
    assert.equal(await page.locator('#admin-access').count(), 0);
    await search.fill('no-such-setting-123');
    await page.getByText(t.noResults, { exact: true }).waitFor();
    await page.getByRole('button', { name: t.clear, exact: true }).click();
    assert.equal(await search.inputValue(), '');
    assert.equal(await page.locator('section[id^=admin-]').count(), 5);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
    const violations = (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations;
    assert.deepEqual(violations.map(({ id }) => id), []);
    await page.screenshot({ path: `${output}/${locale}-${width}.png`, fullPage: true });
    await page.goto(`${base}&restricted=1`);
    assert.equal(await page.locator('a[href^="/admin/users"]').count(), 0);
    assert.equal(await page.locator('a[href^="/admin/roles"]').count(), 0);
    assert.equal(await page.locator('a[href^="/admin/ticket-settings"]').count(), 2);
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('Passed admin hub: EN/AR at 1440/1280/1024/768/390, hydrated search/empty/reset, keyboard, allowed/denied links, axe, overflow and screenshots. Controlled session fixtures; no live business data.');
} finally {
  await browser.close();
  await new Promise(done => server.close(done));
}
