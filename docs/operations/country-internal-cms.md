# Saudi and Iraq internal CMS isolation

Owner: ASh-GroupX. Requested 2026-12-06.

## Agreed destinations

| Country | Hostname | Private repository | Country administrator |
| --- | --- | --- | --- |
| Saudi Arabia | ksa.cms.alobaidi-car.com | ASh-GroupX/CMS-Internal-KSA | Independent Saudi account |
| Iraq | iraq.cms.alobaidi-car.com | ASh-GroupX/CMS-Internal-Iraq | Independent Iraq account |

Jordan remains at cms.laith-alobaidi-crm.com. Its migration and user communications are deferred. No redirects, DNS changes, database migrations or releases to Jordan are authorized by the country rollout.

## Resource boundary

Each country must have its own application/API processes, PostgreSQL database and database role, Redis queues/credentials, attachment storage boundary, session store, backups, environment secrets and release workflow. On 2026-12-06 the user explicitly accepted using the current VPS with CPU/memory limits. Use distinct Compose projects, private networks, named volumes and host loopback ports. Enforce resource limits and check available host capacity before startup. Hardware and disk I/O remain shared; do not claim zero performance impact. Do not route country API/data requests to Jordan's services.

Use private repositories with independent deployment credentials. A country release must never have access to the other country's or Jordan's deployment credentials. Start with an empty database and explicit reference-data/account bootstrap. Do not copy Jordan customers, tickets, staff accounts, audit records or credentials. Historical CRM repair/data migrations require replacement by an empty-schema country baseline before provisioning.

## Product boundary

Country sites expose internal ticket creation, department and personal queues, notes/mentions, attachments, approvals, routing, resolution, and authorized reporting. Administration groups users/access, organization, ticket fields/actions/approvals, routing/reference lists and system notifications. English/LTR and Arabic/RTL remain required.

Disable customer CRM, customer portal/QR intake, service bookings, DMS adapters and unrelated integrations in the backend runtime and public route boundary. Hiding navigation is not sufficient. Audit, session RBAC, CSRF, branch/department scope and existing transaction requirements remain mandatory. Reuse verified modules through a reduced runtime composition; no new frontend workflow authority.

## Super-admin boundary

A country ADMIN controls its own deployment only. Country role editors cannot grant cross-country authority. One central super-admin identity must receive explicit, revocable country grants through a separately authenticated and audited management boundary. Never share wildcard cookies, databases, country admin passwords, browser tokens or provider secrets between sites.

Before implementing federation, choose a central identity/control-plane deployment and provision its trust configuration. A launcher containing two links or two accounts with the same email does not constitute a centralized super-admin service. Until the service and trust boundary pass proof, record super-admin as pending rather than exposing a mock selector.

## Bounded implementation sequence

1. Verify categorized admin hub independently; keep Jordan production unchanged.
2. Create private country repositories from a secret-free source snapshot. Remove inherited Jordan deployment workflows. Add country identity, release-readiness gates and this plan. Repository creation is a foundation milestone, not country launch.
3. Extract internal-only API/web/worker composition and clean database bootstrap. Test allowed ticket paths and denied CRM/portal/booking paths directly, including authenticated requests, encoded paths, host/cookie isolation and country mismatch. Verify the reduced module graph excludes provider calls and CRM background jobs.
4. Implement central super-admin identity/grants/revocation and audited country administration using backend adapters and test doubles. Cover a permitted super admin and denied country admin, forged grants and revoked sessions. Document the API contract.
5. Supply hosting and DNS access. Verify server capacity, isolated secrets/storage/backups and restore. Configure TLS for both complete hostnames; an ordinary *.alobaidi-car.com certificate does not cover these nested names.
6. Run country CI, independent review and signed-in EN/AR UAT before DNS cutover. Test no cross-country ticket/user/settings/session access and no customer portal exposure. Publish each country independently. Jordan moves only after a separate user-authorized migration window.

## Access still needed

- DNS administration for alobaidi-car.com is available in the signed-in Hostinger account (verified read-only on 2026-12-06). Existing apex/www and wildcard Vercel records must be preserved; add only the two explicit country records after hosting and TLS are ready.
- Hostinger currently lists one KVM 8 VPS, 32 GB RAM / 400 GB disk, serving Jordan (confirmed against public Jordan DNS). Inspected usage was approximately 47% CPU and 47% memory. The user accepted shared compute with resource limits; no VPS purchase is needed. Do not store infrastructure addresses or account secrets in this plan.
- Names/emails for initial country administrators and the super admin, supplied securely when account provisioning begins.
- Central identity provider/control-plane environment and separate per-country secret storage.

## Proof status

This document specifies the required implementation. It does not claim that country runtimes, federation, DNS or hosting have been deployed. Cite REQ-ADMIN-001, REQ-RBAC-001, METHOD-AUDIT-001, METHOD-API-001, ARCH-UI-001 and UI-DESIGN-001 in implementation evidence. Add explicit country-isolation requirements to the SRS before country acceptance; the existing SRS has no tenant-isolation contract.
