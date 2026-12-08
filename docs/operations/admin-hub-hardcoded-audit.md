# Admin hub hardcoded-value audit

Scope: `apps/web/src/app/(staff)/admin/**`, `apps/web/src/components/admin-hub/**`,
`apps/web/src/lib/admin-hub-catalog.ts`, `apps/web/src/lib/staff-session-api.ts`, and the
admin-page components they render (`portal-intake-settings`).

Method: targeted searches by category (inline locale ternaries, literal Jordan names and
phone formats, seeded IDs, hex or ad-hoc colors, URL and domain fallbacks, limits, and
English messages in server actions). About 990 regex matches across 47 files were
returned by a broad first pass; this list is the reviewed subset. Other admin pages were
not read line by line, so the list is not exhaustive.

Priority: **High** = can show invented data or block correct behavior; **Med** = user-facing
text or config that should not be in code; **Low** = style or consistency.

## High

| # | File:line | What is hardcoded | Should move to |
| - | --- | --- | --- |
| 1 | `booking-settings/page.tsx:39-47` | Default service centers (`center_main`/`MAIN_CENTER`, `center_north`/`NORTH_CENTER`) are merged into the effective list. | Backend reference data. Remove the client-side merge. |
| 2 | `booking-settings/page.tsx:61-72` | Default maintenance types (`maint_periodic_10k/20k/40k`, `maint_oil_filter`, `maint_brake_pads`, `maint_general_check`) and default car models are merged in the same way. | Backend reference data, created by an explicit bootstrap. |
| 3 | `booking-settings/page.tsx:34-36` | Loads use `.catch(() => [])`, so a failed API call looks identical to an empty catalog, and the defaults in #1-2 then appear as real options. | Surface a load error state; do not fall back to invented rows. |

## Medium

| # | File:line | What is hardcoded | Should move to |
| - | --- | --- | --- |
| 4 | `booking-settings/page.tsx:40-41` | Jordan-specific center names in English and Arabic (`AMMAN Service Center`, `مركز صيانة عمان`, `North Service Center`). | Data (center records). |
| 5 | `booking-settings/amman-notes-import-tab.tsx:21` | Defaults `centerId = 'center_main'` and `variant = 'amman'`. | Import configuration per source. |
| 6 | `booking-settings/amman-notes-import-tab.tsx:29` | Expected row counts `62` and `359` for periodic/notes imports. | Per-import configuration or validation from the source file. |
| 7 | `booking-settings/booking-settings-view.tsx:234-236` | Irbid import: `expectedCount={128}`, `expectedCount={160}`, `centerId="center_north"`, `variant="irbid"`. | Import configuration, keyed by center. |
| 8 | `booking-settings/amman-notes-import-tab.tsx:89` | Maintenance type matched by a built ID template, `` `maint_periodic_${mileage / 1000}k` ``, which couples the import to the seeded ID scheme. | Lookup by a stable maintenance code. |
| 9 | `booking-settings/service-center-dialog.tsx:134` | Placeholder `+962 6 000 0000` (Jordan phone format). | Locale/country config, or an i18n placeholder. |
| 10 | `booking-settings/service-center-dialog.tsx:146` | Placeholder address `Wasfi Al-Tal St, Amman` (user-facing, not in i18n). | i18n placeholder. |
| 11 | `booking-settings/sms-reminder-tab.tsx:67` | Limit `max={720}` hours. | Server-side setting, returned with the reminder config. |
| 12 | `booking-settings/sms-reminder-tab.tsx:71` | Placeholder sender number `+962790000000`. | Config or i18n placeholder. |
| 13 | `booking-settings/sms-reminder-tab.tsx:76` | Limit `maxLength={1000}` for the message template. | Server-side limit. |
| 14 | `booking-settings/maintenance-types-tab.tsx:119` and `service-centers-tab.tsx:92` | Client-generated IDs `` `maint_${Date.now()}` `` and `` `center_${Date.now()}` ``. | Server-generated IDs. |
| 15 | `portal-intake/actions.ts:9` | Fallback public origin `https://cms.laith-alobaidi-crm.com` (Jordan production domain). | Required environment variable with no code fallback. |
| 16 | `booking-settings/booking-lane-actions.ts:7`, `user-rules-actions.ts:6`, `complaint-settings/actions.ts:6`, `internal-tickets/actions.ts:6`, `ticket-settings/actions.ts:6`, `admin/actions.ts:7`, `roles/actions.ts:6`, `users/actions.ts:6`, `lib/staff-session-api.ts:37` | Duplicated API base-URL fallback `http://localhost:3000`. | One configuration module. |

## Medium: inline text that bypasses i18n

| # | File:line | Current text | Fix |
| - | --- | --- | --- |
| 17 | `portal-intake/fields/page.tsx:14` | Inline ternary `غير مصرح` / `Access denied`. The key already exists in `portal-intake` i18n (`forbidden`). | Use the existing i18n key. |
| 18 | `components/portal-intake-settings/index.tsx:53` | Inline ternary `تخصيص حقول الشكوى` / `Customize complaint fields`. | Move to the portal-intake i18n file. |
| 19 | `booking-lane-actions.ts:30` | English error `Could not connect to the booking service`, returned to the UI. | Return an error code; localize on the client. |
| 20 | `booking-settings/user-rules-actions.ts:62,65,83` | English errors `Unable to load reminder settings`, `Unable to save reminder settings`. | Error codes mapped to i18n. |
| 21 | `internal-tickets/actions.ts:54,81,92,113` and `ticket-settings/actions.ts:43,54,64` | Thrown English errors such as `Failed to create reason`. | Error codes mapped to i18n. |
| 22 | Other inline `locale === 'ar' ? … : …` ternaries (9 matches across `admin/**`) | Mixed Arabic/English literals in components. | Move into each module's i18n file. |

## Low: colors and authorization consistency

| # | File:line | Issue | Fix |
| - | --- | --- | --- |
| 23 | `ticket-settings/department-routing-form.tsx:89,100,120,121` | Ad-hoc colors `text-blue-600`, `text-emerald-600`, `bg-blue-600`, `bg-emerald-600`, `bg-blue-500/10`. | Design tokens (`text-status-info`, `text-status-success`, and so on). |
| 24 | `api-keys/page.tsx:18` | Checks `principal.roleCode !== 'ADMIN'` directly. The server remains authoritative, but this bypasses the shared nav-rule helper. | Use `canAccessAdminSection` / a shared helper. |
| 25 | `booking-settings/user-rules-tab.tsx:59` | `u.role?.code === 'ADMIN'` literal in UI logic. | Derive from server-provided capabilities. |

## Not in this audit

- Admin pages not listed above were not read line by line. Their broad matches are
  expected to contain similar patterns (#17-22), but this has not been confirmed.
- No changes were made to business logic (#1-3, #5-8 and #15 need owner decisions).
