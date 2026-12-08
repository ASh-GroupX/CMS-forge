import React from 'react';
import { cookies, headers } from 'next/headers';
import { resolveLocale } from '../../../../i18n/staff-shell';
import { serviceBookingText } from '../../../../i18n/staff-service-booking';
import { fetchBranchRules, type DayRule } from '../../../../lib/staff-service-bookings-api';
import { fetchCarModelsResult, fetchMaintenanceTypesResult, fetchServiceCentersResult } from '../../../../lib/staff-service-catalog-api';
import { BookingSettingsView } from './booking-settings-view';

export const dynamic = 'force-dynamic';

type SearchParams = { locale?: string | string[] };

export default async function BookingSettingsAdminPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const requestHeaders = await headers();
  const cookieStore = await cookies().catch(() => null);
  const cookieHeader = requestHeaders.get('cookie') || cookieStore?.toString() || '';
  const locale = resolveLocale(params?.locale || requestHeaders.get('x-cms-locale') || undefined);
  const t = serviceBookingText[locale] || serviceBookingText.en;

  // Show exactly what the server returns (including inactive rows, so they can be reactivated).
  // No built-in rows are added: a missing row must not look like real data.
  const [centersLoad, carModelsLoad, maintenanceLoad] = await Promise.all([
    fetchServiceCentersResult(false, cookieHeader),
    fetchCarModelsResult(false, cookieHeader),
    fetchMaintenanceTypesResult(false, cookieHeader),
  ]);

  if (!centersLoad.ok || !carModelsLoad.ok || !maintenanceLoad.ok) {
    return (
      <section aria-label={t.adminSettings.title} className="w-full">
        <div className="rounded-md border border-line-subtle bg-surface p-6" role="alert">
          <h1 className="text-lg font-semibold text-content-strong">{t.adminSettings.title}</h1>
          <p className="mt-2 text-sm text-status-error">{t.adminSettings.loadError}</p>
        </div>
      </section>
    );
  }

  const effectiveCenters = centersLoad.items;
  const effectiveCarModels = carModelsLoad.items;
  const effectiveMaintenanceTypes = maintenanceLoad.items;

  const rulesLists = await Promise.all(
    effectiveCenters.map((c) => fetchBranchRules(c.id, cookieHeader).catch(() => [] as DayRule[])),
  );

  const rulesByBranch: Record<string, DayRule[]> = {};
  effectiveCenters.forEach((c, idx) => {
    rulesByBranch[c.id] = rulesLists[idx] || [];
  });

  return (
    <section aria-label={t.adminSettings.title} className="w-full">
      <BookingSettingsView
        carModels={effectiveCarModels}
        centers={effectiveCenters}
        locale={locale}
        maintenanceTypes={effectiveMaintenanceTypes}
        rulesByBranch={rulesByBranch}
        t={t}
      />
    </section>
  );
}
