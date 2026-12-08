import type { ServiceAppointment } from './staff-service-bookings-api';

// Merge appointment rows by id. Later rows win, so fresh server data replaces a stale copy of the same booking,
// while rows only this session knows about (created here, or loaded for another month) are kept.
export function mergeAppointmentsById(current: ServiceAppointment[], incoming: ServiceAppointment[]): ServiceAppointment[] {
  return [...new Map([...current, ...incoming].map((row) => [row.id, row] as const)).values()];
}
