# Current State

- 2027-01-02: Complaint file download no longer crashes the Jordan API. User approved release to `production` on 2027-01-02. See evidence.md.
- 2026-12-27: Internal-ticket Working Notes mentions fixed for non-admin staff on fix/internal-ticket-mention-scope (Jordan). Passed locally; user approved release to `production` on 2026-12-27. See evidence.md.
- 2026-12-15: Admin hub page permissions added on claude/project-thread-ue7336 (Jordan only). Passed locally; PR open for review; not deployed. See evidence.md.
Date: 2026-12-06
Status: Admin hub verified locally; country foundations in progress
Risk: High (country isolation and super-admin authority)

- User confirmed ksa.cms.alobaidi-car.com and iraq.cms.alobaidi-car.com, fully separate tickets/users/roles/settings, country admins and one central super admin. Jordan migration deferred.
- User accepted the existing VPS with CPU/memory limits. Hostinger DNS access verified read-only. Only the existing Jordan VPS is listed; SSH using an existing local identity succeeded. No DNS, server or production data mutations made.
- Private GitHub repositories created: ASh-GroupX/CMS-Internal-KSA and CMS-Internal-Iraq; source population pending. Existing Git credential-manager authentication used without exposing credentials.
- Categorized searchable EN/AR admin hub implemented on codex/country-cms-foundation. Passed: sequential web shell 259/259, typecheck, lint/boundaries, OpenAPI, 96 visual previews, 24 accessibility previews, 5 performance previews; hydrated EN/AR 1440/1280/1024/768/390 proof with search/empty/reset, keyboard, restricted-session links and axe. Screenshots inspected; fixed Arabic narrow-width text shrink.
- Failed: default local production build crashed with V8/Turbopack out-of-memory while host free physical memory was under 400 MB. Initial parallel web tests also hit esbuild memory exhaustion; full sequential rerun Passed. No build pass claimed. Source staging/country CI will supply further proof.
- Next: populate repositories without credentials/uploads/production data or Jordan auto-deploy; implement and verify reduced internal-only runtime, clean country bootstrap, bounded Compose resources, central super-admin trust. No country launch or phase acceptance claimed.
- Existing outputs/tmp/uploads remain untouched and excluded.
