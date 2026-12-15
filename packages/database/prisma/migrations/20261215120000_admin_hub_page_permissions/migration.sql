-- Admin hub pages that were hard-gated to the ADMIN role get their own assignable permissions.
-- Only the ADMIN role is granted them here, so every other role keeps exactly the access it had.
INSERT INTO "permissions" ("id", "code", "name_en", "name_ar", "is_active", "created_at", "updated_at")
VALUES
  ('perm_ticket_reasons_manage', 'TICKET_REASONS_MANAGE', 'Manage ticket waiting, resolution, reject, and close reasons', 'إدارة أسباب الانتظار والحل والرفض والإغلاق للتذاكر', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('perm_ticket_routing_manage', 'TICKET_ROUTING_MANAGE', 'Manage department ticket routing', 'إدارة توجيه التذاكر بين الأقسام', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('perm_ticket_fields_manage', 'TICKET_FIELDS_MANAGE', 'Manage department ticket form fields', 'إدارة حقول نموذج التذاكر للأقسام', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('perm_ticket_user_rules_manage', 'TICKET_USER_RULES_MANAGE', 'Manage staff ticket action rules', 'إدارة قواعد إجراءات التذاكر للموظفين', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('perm_booking_lanes_manage', 'BOOKING_LANES_MANAGE', 'Manage booking lanes', 'إدارة مسارات الحجز', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('perm_booking_calendar_manage', 'BOOKING_CALENDAR_MANAGE', 'Manage booking calendar closures', 'إدارة أيام إغلاق تقويم الحجز', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('perm_booking_user_rules_manage', 'BOOKING_USER_RULES_MANAGE', 'Manage staff booking rules', 'إدارة قواعد الحجز للموظفين', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('perm_booking_sms_manage', 'BOOKING_SMS_MANAGE', 'Manage booking SMS reminders', 'إدارة رسائل تذكير الحجز', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('perm_portal_intake_manage', 'PORTAL_INTAKE_MANAGE', 'Manage QR complaint intake', 'إدارة استقبال شكاوى QR', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

WITH granted AS (
  INSERT INTO "role_permissions" ("role_id", "permission_id")
  SELECT r."id", p."id"
  FROM "roles" r
  JOIN "permissions" p ON p."code" IN ('TICKET_REASONS_MANAGE', 'TICKET_ROUTING_MANAGE', 'TICKET_FIELDS_MANAGE', 'TICKET_USER_RULES_MANAGE', 'BOOKING_LANES_MANAGE', 'BOOKING_CALENDAR_MANAGE', 'BOOKING_USER_RULES_MANAGE', 'BOOKING_SMS_MANAGE', 'PORTAL_INTAKE_MANAGE')
  WHERE r."code" = 'ADMIN'
  ON CONFLICT ("role_id", "permission_id") DO NOTHING
  RETURNING "role_id", "permission_id"
)
INSERT INTO "audit_logs" ("id", "event_type", "action", "target_type", "target_id", "metadata")
SELECT 'audit_admin_hub_perm_' || granted."role_id" || '_' || granted."permission_id", 'CONFIG', 'role_permission_seeded', 'role', granted."role_id",
       jsonb_build_object('permissionId', granted."permission_id", 'source', 'migration')
FROM granted;
