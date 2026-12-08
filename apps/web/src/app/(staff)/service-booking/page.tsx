import React from 'react';
import { headers } from 'next/headers';
import { resolveLocale, staffShellText } from '../../../i18n/staff-shell';
import { fetchCarModels, fetchMaintenanceTypes, fetchServiceCenters } from '../../../lib/staff-service-catalog-api';
import {
  fetchMyBookingRules,
  fetchServiceAppointments,
  fetchServiceBookingLanes,
  type CarModel,
  type MaintenanceType,
  type ServiceAppointment,
  type ServiceCenter,
} from '../../../lib/staff-service-bookings-api';
import { getTodayDateString } from './service-booking-utils';
import { serviceBookingWindow } from '../../../lib/service-booking-window';
import { ServiceBookingProvider } from './service-booking-context';
import { ServiceBookingView } from './service-booking-view';

export const dynamic = 'force-dynamic';

type SearchParams = {
  locale?: string | string[];
  date?: string;
};

export default async function ServiceBookingPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const requestHeaders = await headers();
  const locale = resolveLocale(params?.locale || requestHeaders.get('x-cms-locale') || undefined);
  const shell = staffShellText[locale];

  const todayStr = params?.date || getTodayDateString();
  const appointmentWindow = serviceBookingWindow(todayStr);
  const cookieHeader = requestHeaders.get('cookie') ?? '';

  // Parallel data fetching with forwarded cookie header
  const [fetchedCenters, carModels, maintenanceTypes, appointmentsResult, userRules] = await Promise.all([
    fetchServiceCenters(true, cookieHeader).catch(() => [] as ServiceCenter[]),
    fetchCarModels(true, cookieHeader).catch(() => [] as CarModel[]),
    fetchMaintenanceTypes(true, cookieHeader).catch(() => [] as MaintenanceType[]),
    fetchServiceAppointments(appointmentWindow, cookieHeader).then((items) => ({ items, error: false })).catch(() => ({ items: [] as ServiceAppointment[], error: true })),
    fetchMyBookingRules(cookieHeader).catch(() => ({
      userId: '', canViewBookings: true, canCreateBookings: true, canRescheduleBookings: true,
      canChangeStatus: true, canCancelBookings: true, canManageSettings: false,
    })),
  ]);

  const defaultBranches = [
    { id: 'center_main', code: 'MAIN_CENTER', nameEn: 'AMMAN Service Center', nameAr: 'مركز صيانة عمان' },
    { id: 'center_north', code: 'NORTH_CENTER', nameEn: 'North Service Center', nameAr: 'مركز صيانة الشمال' },
  ];

  const fetchedBranches = fetchedCenters.map((c) => ({
    id: c.id,
    code: c.code,
    nameEn: c.nameEn,
    nameAr: c.nameAr,
  }));

  const branches = [
    ...fetchedBranches,
    ...defaultBranches.filter((def) => !fetchedBranches.some((b) => b.id === def.id || b.code === def.code)),
  ];
  const bookingLanes = (await Promise.all(
    branches.map((branch) => fetchServiceBookingLanes(branch.id, false, cookieHeader).catch(() => [])),
  )).flat();

  const defaultCarModels: CarModel[] = [
    { id: 'car_tiggo8_pro', nameEn: 'Chery Tiggo 8 Pro', nameAr: 'شيري تيجو 8 برو', brand: 'Chery', isActive: true },
    { id: 'car_tiggo7_pro', nameEn: 'Chery Tiggo 7 Pro', nameAr: 'شيري تيجو 7 برو', brand: 'Chery', isActive: true },
    { id: 'car_tiggo4_pro', nameEn: 'Chery Tiggo 4 Pro', nameAr: 'شيري تيجو 4 برو', brand: 'Chery', isActive: true },
    { id: 'car_arrizo6_pro', nameEn: 'Chery Arrizo 6 Pro', nameAr: 'شيري أريزو 6 برو', brand: 'Chery', isActive: true },
    { id: 'car_model_patrol', nameEn: 'Nissan Patrol', nameAr: 'نيسان باترول', brand: 'Nissan', isActive: true },
    { id: 'car_model_sunny', nameEn: 'Nissan Sunny', nameAr: 'نيسان صني', brand: 'Nissan', isActive: true },
  ];
  const effectiveCarModels: CarModel[] = [
    ...carModels,
    ...defaultCarModels.filter((def) => !carModels.some((c) => c.id === def.id || (c.nameEn.toLowerCase() === def.nameEn.toLowerCase() && c.brand === def.brand))),
  ];

  const effectiveMaintenanceTypes = maintenanceTypes;

  return (
    <section aria-label="Service Center Booking" className="grid gap-4 w-full" dir={shell.dir}>
      <ServiceBookingProvider
        initialAppointments={appointmentsResult.items}
        initialBranches={branches}
        initialBookingLanes={bookingLanes}
        initialCarModels={effectiveCarModels}
        initialDate={todayStr}
        initialMaintenanceTypes={effectiveMaintenanceTypes}
        initialUserRules={userRules}
        locale={locale}
      >
        <ServiceBookingView bookingLoadError={appointmentsResult.error} />
      </ServiceBookingProvider>
    </section>
  );
}
