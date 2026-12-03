# Working Notes @mentions
Status: Complete locally; not deployed
Date: 2026-12-03
Risk: High (recipient scope and internal collaboration)
Model tier: T4_ARCHITECTURE
SRS: REQ-COLLAB-001, REQ-COMMENTS-001, REQ-NOTIFY-001, REQ-RBAC-001, METHOD-AUDIT-001, METHOD-API-001, UI-DESIGN-001

Completed bounded slices:
1. Scoped name/username directory search; localized mention notices and ticket labels; complaint creator notice deduplication.
2. Shared accessible @ picker, complaint note integration and saved mention display.
3. Internal-ticket read/recipient policy, atomic note/activity/snapshot/audit, post-commit in-app/email notices and HTTP session/CSRF proof.
4. OpenAPI routes/schemas and typed internal-note contracts client/server actions.
5. Internal-ticket note integration, localized display and EN/AR browser proof for both forms.

Passed: typecheck, lint/boundaries/wiring/source budgets, OpenAPI, build/final API compile, root tests/coverage, focused API/web suites, visual/accessibility, four mention browser scenarios with screenshot inspection, diff check. Detailed commands/counts, repaired failures and security self-check are in evidence.md.

No new access grants, schema, portal or workflow changes. No deployment performed. No backlog phase acceptance claimed. Next optional operational work: separately requested deployment and authenticated staff UAT; real provider/mailbox arrival remains Not Run.

Deployment authorized by user on 2026-12-03. Release scope: commit the verified mention feature on codex/working-notes-mentions, merge the current production Redis retention fix without rewriting history, run release checks, trigger the existing production workflow, monitor validation/backup/build/health, and verify the public deployment SHA. No database schema change or production record mutation planned.

Predeployment repair scope (T4_ARCHITECTURE): default departments are global (branch_id NULL), so mention resolution must fall back to the ticket requester's stored branch, never client/session input. Edit only internal-ticket mention helper/service + focused regression; rerun internal-ticket suite/typecheck/lint/OpenAPI before release. Release held until this passes.
