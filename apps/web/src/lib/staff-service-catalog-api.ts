import { getApiBaseUrl, getAuthHeaders, type CarModel, type MaintenanceType, type ServiceCenter } from './staff-service-bookings-api';

// Catalog loaders (centers, car models, maintenance types). Result variants report a failed load instead of
// hiding it as an empty list; the plain fetchers keep their old contract for existing callers.
export type CatalogLoad<T> = { ok: true; items: T[] } | { ok: false };

export async function fetchCarModelsResult(activeOnly = true, cookieHeader?: string): Promise<CatalogLoad<CarModel>> {
  const base = `${getApiBaseUrl()}/service-bookings`;
  const headers = await getAuthHeaders(cookieHeader);
  let res = await fetch(`${base}/car-models?all=${!activeOnly}`, { headers, cache: 'no-store' }).catch(() => null);
  if (!res || !res.ok) {
    res = await fetch(`${base}/master-data/car-models?all=${!activeOnly}`, { headers, cache: 'no-store' }).catch(() => null);
  }
  if (!res || !res.ok) return { ok: false };
  const json = await res.json().catch(() => null);
  if (json === null) return { ok: false };
  return { ok: true, items: Array.isArray(json) ? json : (json.carModels ?? json.items ?? []) };
}

export async function fetchCarModels(activeOnly = true, cookieHeader?: string): Promise<CarModel[]> {
  const result = await fetchCarModelsResult(activeOnly, cookieHeader);
  return result.ok ? result.items : [];
}

export async function fetchMaintenanceTypesResult(activeOnly = true, cookieHeader?: string): Promise<CatalogLoad<MaintenanceType>> {
  const base = `${getApiBaseUrl()}/service-bookings`;
  const headers = await getAuthHeaders(cookieHeader);
  let res = await fetch(`${base}/maintenance-types?all=${!activeOnly}`, { headers, cache: 'no-store' }).catch(() => null);
  if (!res || !res.ok) {
    res = await fetch(`${base}/master-data/maintenance-types?all=${!activeOnly}`, { headers, cache: 'no-store' }).catch(() => null);
  }
  if (!res || !res.ok) return { ok: false };
  const json = await res.json().catch(() => null);
  if (json === null) return { ok: false };
  return { ok: true, items: Array.isArray(json) ? json : (json.maintenanceTypes ?? json.items ?? []) };
}

export async function fetchMaintenanceTypes(activeOnly = true, cookieHeader?: string): Promise<MaintenanceType[]> {
  const result = await fetchMaintenanceTypesResult(activeOnly, cookieHeader);
  return result.ok ? result.items : [];
}

export async function fetchServiceCentersResult(activeOnly = true, cookieHeader?: string): Promise<CatalogLoad<ServiceCenter>> {
  const url = `${getApiBaseUrl()}/service-bookings/centers?all=${!activeOnly}`;
  const res = await fetch(url, { headers: await getAuthHeaders(cookieHeader), cache: 'no-store' }).catch(() => null);
  if (!res || !res.ok) {
    console.error(`[fetchServiceCenters] failed with status ${res?.status ?? 'network error'}: ${res?.statusText ?? ''}`);
    return { ok: false };
  }
  const json = await res.json().catch(() => null);
  if (json === null) return { ok: false };
  return { ok: true, items: Array.isArray(json) ? json : (json.centers ?? []) };
}

export async function fetchServiceCenters(activeOnly = true, cookieHeader?: string): Promise<ServiceCenter[]> {
  const result = await fetchServiceCentersResult(activeOnly, cookieHeader);
  return result.ok ? result.items : [];
}
