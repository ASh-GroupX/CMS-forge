---
type: forge.module
title: InternalTickets Module
description: Agent context boundary for the internal-tickets backend module.
tags: [backend, module, agent-context]
---

# InternalTickets Module

Agent context manifest. Read this before editing the module. It defines the
module's boundary so you can work in a fresh context without scanning the tree.

## Public surface

- `InternalTicketsService` is the only export other modules may import, including
  the bounded, branch-scoped external read projection.

## Owns tables

- `internal_tickets`
- `ticket_notes`
- `ticket_activities`
- `ticket_ratings`
- `ticket_categories`
- `ticket_waiting_reasons`
- `ticket_close_reasons` (admin-managed reasons for closing a ticket without completing it;
  a reason already used by a ticket is deactivated, never deleted)
- `ticket_sla_options`
- `ticket_reminders` (private per-user reminders; every create, done and cancel is audited
  as `internal_ticket_reminder_*` without the note text)
- `ticket_customer_phones` (normalized department phone-rule values; scoped lookups)
- `department_ticket_custom_fields`
- `audit_logs` (append-only phone-rule ticket creation audit in the create transaction,
  `internal_ticket_fields_update` when a manager edits department field values, and
  `internal_ticket_closed_not_completed` when a ticket is closed without completing it)

## Reads (no writes)

- `service_car_models` (active rows) and `complaint_root_causes` (active rows): the
  same CRM complaint lists back the `CAR_MODEL` and `ROOT_CAUSE` department field
  types, so tickets never keep a copied list. Values are stored as id + name snapshots.

## May depend on

- `core/*` (prisma, errors, audit, rbac, correlation).
- `modules/auth`
- `modules/attachments`
- `modules/notifications` (post-commit in-app dispatch only)
- `modules/communication-groups` public service for staff search and resolution;
  the internal-ticket read policy decides every recipient. Whoever may open the
  ticket may be mentioned; the requester's branch never narrows it.
- Other modules' public services only. Never import another module repository,
  `dto/`, or Prisma model type.

## SRS

- REQ-FILES-001
- REQ-RBAC-001 (department field edits: receiving-department managers and admins only)
- REQ-NOTIFY-001
- REQ-COLLAB-001 (direct staff mentions; snapshots in NOTE_ADDED activity details)
- METHOD-AUDIT-001
- METHOD-API-001
- METHOD-TEST-001
- ARCH-UI-001
- UI-DESIGN-001
