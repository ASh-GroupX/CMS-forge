-- Personal reminders on internal tickets ("remind me about this ticket on <date>").
-- Additive only: a new enum and table. No existing table or row is changed.
DO $$ BEGIN
  CREATE TYPE "TicketReminderStatus" AS ENUM ('PENDING', 'DONE', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "ticket_reminders" (
    "id" TEXT NOT NULL,
    "ticket_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "remind_at" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "status" "TicketReminderStatus" NOT NULL DEFAULT 'PENDING',
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ticket_reminders_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ticket_reminders_user_id_status_remind_at_idx" ON "ticket_reminders"("user_id", "status", "remind_at");
CREATE INDEX IF NOT EXISTS "ticket_reminders_ticket_id_idx" ON "ticket_reminders"("ticket_id");

DO $$ BEGIN
  ALTER TABLE "ticket_reminders" ADD CONSTRAINT "ticket_reminders_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "internal_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "ticket_reminders" ADD CONSTRAINT "ticket_reminders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
