# Current State
Date: 2026-11-29
Status: Saved report status checkboxes deployed at d202a741e2a85451a5c77db529ab75546036b39e
Risk: Medium (presentation preferences only)

- Detailed Case Records Drill-Down now offers state checkboxes, Select all, Clear selection, and explicit Save columns.
- Saved state choices are isolated per user/browser, survive reload, and retain hidden choices when changing record type or global status.
- Selector respects global status/type scope; empty selection has a recovery instruction. Selection resets status paging; grid and independent card scrolling remain.
- Passed web 255/255, API reports 54/54, focused EN/AR workspace browser tests, standalone report browser 46 assertions, typecheck, lint, OpenAPI, build, and diff check. EN/AR screenshots inspected.
- Fresh reviewer confirmed status-intersection blocker repaired, no remaining blocker.
- Backend authorization, query scope, audit, and portal projections unchanged. No record data stored in preferences.
- Production run 46235059071 passed validation and deployment. Live health returned 200 with exact revision. Signed-in live UAT Not Run. Existing outputs/tmp/uploads excluded.
