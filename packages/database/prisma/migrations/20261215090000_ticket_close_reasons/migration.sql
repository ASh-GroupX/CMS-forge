-- Close an internal ticket without completing it (e.g. the request failed).
-- Additive only: a new admin-managed reasons table and two nullable ticket columns.
-- Existing tickets keep close_reason_id NULL, so every ticket closed before this stays "Completed".
CREATE TABLE IF NOT EXISTS "ticket_close_reasons" (
    "id" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "reason_en" TEXT NOT NULL,
    "reason_ar" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ticket_close_reasons_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ticket_close_reasons_department_id_idx" ON "ticket_close_reasons"("department_id");

DO $$ BEGIN
  ALTER TABLE "ticket_close_reasons" ADD CONSTRAINT "ticket_close_reasons_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "internal_tickets" ADD COLUMN IF NOT EXISTS "close_reason_id" TEXT;
ALTER TABLE "internal_tickets" ADD COLUMN IF NOT EXISTS "close_details" TEXT;

-- RESTRICT: a reason used by a closed ticket is deactivated instead of deleted, so the ticket
-- never silently turns back into "Completed".
DO $$ BEGIN
  ALTER TABLE "internal_tickets" ADD CONSTRAINT "internal_tickets_close_reason_id_fkey" FOREIGN KEY ("close_reason_id") REFERENCES "ticket_close_reasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
