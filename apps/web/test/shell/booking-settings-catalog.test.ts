import assert from 'node:assert/strict';
import test from 'node:test';
import {
  fetchCarModels,
  fetchCarModelsResult,
  fetchMaintenanceTypesResult,
  fetchServiceCenters,
  fetchServiceCentersResult,
} from '../../src/lib/staff-service-catalog-api';
import { PERIODIC_MAINTENANCE_TYPE_IDS, PERIODIC_MILEAGES, closestPeriodicMileage } from '../../src/lib/amman-notes-import';
import { serviceBookingText } from '../../src/i18n/staff-service-booking';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function withFetch<T>(impl: typeof fetch, run: () => Promise<T>): Promise<T> {
  const original = globalThis.fetch;
  globalThis.fetch = impl;
  try {
    return await run();
  } finally {
    globalThis.fetch = original;
  }
}

const cookie = 'cms_staff_session=catalog-test';

test('a failed load is reported as a failure, never as an empty catalog', async () => {
  await withFetch(async () => json({ message: 'down' }, 500), async () => {
    assert.deepEqual(await fetchServiceCentersResult(false, cookie), { ok: false });
    assert.deepEqual(await fetchCarModelsResult(false, cookie), { ok: false });
    assert.deepEqual(await fetchServiceCenters(false, cookie), []);
    assert.deepEqual(await fetchCarModels(false, cookie), []);
  });
});

test('a network error is reported as a failure', async () => {
  await withFetch(async () => { throw new TypeError('fetch failed'); }, async () => {
    assert.deepEqual(await fetchServiceCentersResult(false, cookie), { ok: false });
    assert.deepEqual(await fetchMaintenanceTypesResult(false, cookie), { ok: false });
  });
});

test('an empty but successful load is valid and stays empty (no invented rows)', async () => {
  await withFetch(async () => json([]), async () => {
    assert.deepEqual(await fetchServiceCentersResult(false, cookie), { ok: true, items: [] });
    assert.deepEqual(await fetchMaintenanceTypesResult(false, cookie), { ok: true, items: [] });
  });
});

test('server rows are returned exactly as sent, including inactive ones', async () => {
  const centers = [{ id: 'center_main', code: 'MAIN_CENTER', nameEn: 'Main', nameAr: 'رئيسي', isActive: false }];
  await withFetch(async () => json(centers), async () => {
    assert.deepEqual(await fetchServiceCentersResult(false, cookie), { ok: true, items: centers });
  });
});

test('maintenance types fall back to the master-data route when the first route fails', async () => {
  const types = [{ id: 'maint_periodic_10k', nameEn: 'Periodic 10k', nameAr: 'دورية', estimatedDurationMinutes: 30, isActive: true }];
  let calls = 0;
  const impl: typeof fetch = async (input) => {
    calls += 1;
    return String(input).includes('/master-data/') ? json(types) : json({}, 404);
  };
  await withFetch(impl, async () => {
    assert.deepEqual(await fetchMaintenanceTypesResult(false, cookie), { ok: true, items: types });
  });
  assert.equal(calls, 2);
});

test('periodic import maps each mileage to the same type the old ID template produced', () => {
  for (const mileage of PERIODIC_MILEAGES) {
    const oldId = `maint_periodic_${mileage / 1000}k`;
    const newId = PERIODIC_MAINTENANCE_TYPE_IDS[mileage];
    if (newId !== undefined) assert.equal(newId, oldId, `mileage ${mileage}`);
  }
  assert.equal(PERIODIC_MAINTENANCE_TYPE_IDS[closestPeriodicMileage(9800)], 'maint_periodic_10k');
  assert.equal(PERIODIC_MAINTENANCE_TYPE_IDS[closestPeriodicMileage(19500)], 'maint_periodic_20k');
});

test('booking settings load-failure message exists in both languages', () => {
  assert.ok(serviceBookingText.en.adminSettings.loadError.length > 0);
  assert.ok(serviceBookingText.ar.adminSettings.loadError.length > 0);
});
