# Working Notes @mentions
Status: Complete; deployed and live revision verified
Date: 2026-12-03
Risk: High (recipient scope and internal collaboration)
Model tier: T4_ARCHITECTURE
SRS: REQ-COLLAB-001, REQ-COMMENTS-001, REQ-NOTIFY-001, REQ-RBAC-001, METHOD-AUDIT-001, METHOD-API-001, UI-DESIGN-001

Working Notes @name/@username mentions are deployed for complaints and internal tickets. Search/selection, saved snapshots, localized linked in-app notifications, and queued email use server-authorized recipients. Shared departments derive scope from the stored requester branch. Existing production Redis retention fix is preserved.

Release: 0da1f9c739594685530c9a0dfd4b7b4fe0a2d28e.
Workflow: https://github.com/ASh-GroupX/CMS-forge/actions/runs/47120295438 — validation and VPS deployment Passed, including backup/health/revision gates.
Passed: local feature/release proof in evidence.md, public landing/health 200 with exact release revision, signed-out mention lookup 401. Temporary rollout gateway error recovered.

Not Run: authenticated live staff mention UAT, real mailbox arrival, independent backup restore. No further deployment work remains. No backlog phase acceptance claimed. Existing outputs/tmp/uploads untouched.
