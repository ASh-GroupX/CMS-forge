import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeAppointmentsById } from '../../src/lib/service-booking-appointments';
import type { ServiceAppointment } from '../../src/lib/staff-service-bookings-api';

const appt = (id: string, date: string, status = 'BOOKED') => ({ id, date, status }) as unknown as ServiceAppointment;

test('a booking created outside the loaded window survives a server refresh', () => {
  // Staff saves a booking two months ahead; the save revalidates the page; the server window only covers +/- 1 month.
  const created = appt('apt-future', '2027-03-10');
  const serverWindow = [appt('apt-today', '2026-12-08')];
  const merged = mergeAppointmentsById([...serverWindow, created], serverWindow);
  assert.ok(merged.some((row) => row.id === 'apt-future'), 'created booking must remain visible');
  assert.equal(merged.length, 2);
});

test('rows loaded for another month are kept when the server window refreshes', () => {
  const loadedOtherMonth = appt('apt-jan', '2027-01-15');
  const serverWindow = [appt('apt-today', '2026-12-08')];
  const merged = mergeAppointmentsById([...serverWindow, loadedOtherMonth], serverWindow);
  assert.deepEqual(merged.map((row) => row.id).sort(), ['apt-jan', 'apt-today']);
});

test('fresh server data replaces the stale copy of the same booking', () => {
  const stale = appt('apt-1', '2026-12-08', 'BOOKED');
  const fresh = appt('apt-1', '2026-12-08', 'CANCELLED');
  const merged = mergeAppointmentsById([stale], [fresh]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0]!.status, 'CANCELLED');
});

test('an empty server response does not wipe bookings the session already has', () => {
  const local = [appt('apt-a', '2027-02-01'), appt('apt-b', '2026-12-09')];
  assert.deepEqual(mergeAppointmentsById(local, []).map((row) => row.id).sort(), ['apt-a', 'apt-b']);
});
