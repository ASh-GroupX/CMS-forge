# Internal-ticket mentions for non-admin staff
Date: 2026-12-27
Status: Implemented and verified locally; user approved release to `production` on 2026-12-27
Risk: High (recipient authorization)
SRS: REQ-COLLAB-001 AC3, REQ-RBAC-001, METHOD-AUDIT-001

After release: one non-admin employee types @ plus two letters of a colleague's name on an existing Jordan ticket and confirms the colleague is listed and notified.

---

# Saudi / Iraq internal CMS and admin organization
Date: 2026-12-06
Status: In progress — bounded implementation plan
Risk: High (country isolation); Medium (admin navigation)
Model tier: T4_ARCHITECTURE
SRS: REQ-ADMIN-001, REQ-RBAC-001, ARCH-UI-001, UI-DESIGN-001, METHOD-API-001

User requests Saudi and Iraq subdomains containing internal tickets only, and clear categorized administration.

Step A (four source files plus tests): searchable categorized admin hub using existing generated shadcn primitives, localized copy and existing server-session permissions. Users, roles/permissions, organization, internal rules/fields/routing/reference lists, notifications and integrations have working links. CRM/booking controls stay in their own category on the existing full CMS. Missing principal exposes no links.

Confirmed: ksa.cms.alobaidi-car.com and iraq.cms.alobaidi-car.com. Fully separate users, roles, tickets, settings and country administrators; a super admin controls both. Private repositories ASh-GroupX/CMS-Internal-KSA and CMS-Internal-Iraq were created. User explicitly accepted the current VPS with CPU/memory limits: isolate country containers/database/cache/storage/network/ports and releases; physical resources remain shared. Jordan migration is deferred; do not change Jordan production DNS or deploy changes to its stack.

Step B (replan before coding): prepare country repository provisioning and isolation architecture in a bounded change (runbook, country manifest/configuration and proof). Prefer isolated per-country stacks over adding tenant filters to the large CRM. Shared super-admin control requires its own authenticated, audited service boundary, never shared country cookies or a frontend selector that grants access. No initial production data copy. GitHub connector can read/write existing repositories but has no create-repository tool; CLI signed out, browser fallback being checked.

Step C: internal-only application/API profile, bounded and tested before country launch. Step D: separately reviewed super-admin control, provisioning, operational proof. DNS/hosting account access and capacity are still required for deployment. Do not claim these steps implemented from a runbook or an empty repository.

Proof A: hub/web shell tests, typecheck, lint/boundaries, openapi:check; Playwright EN/AR responsive screenshots, keyboard and axe; inspect screenshots against existing admin design tokens. Record actual results. Country isolation and production deployment remain pending.
