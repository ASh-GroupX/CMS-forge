import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

// In production Caddy strips /api and sends the request straight to the API, skipping the Next.js
// proxy routes. The badge address must therefore exist, with the prefix removed, as an API route.
test('reminder badge address works through both the Next.js proxy and the production proxy', () => {
  const badge = readFileSync('apps/web/src/components/reminder-indicator.tsx', 'utf8');
  const address = badge.match(/fetch\('(\/api\/[^'?]+)/)?.[1];
  assert.ok(address, 'badge must fetch an /api address');

  const controller = readFileSync('apps/api/src/modules/internal-tickets/internal-ticket-reminders.controller.ts', 'utf8');
  const prefix = controller.match(/@Controller\('([^']+)'\)/)?.[1];
  const route = controller.match(/@Get\('([^']+)'\)/)?.[1];
  assert.equal(address.replace(/^\/api/, ''), `/${prefix}/${route}`);
  assert.ok(existsSync(`apps/web/src/app${address}/route.ts`), 'the Next.js proxy must serve the same address');
});
