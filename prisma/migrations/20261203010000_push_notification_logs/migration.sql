-- CreateTable
CREATE TABLE IF NOT EXISTS "push_notification_logs" (
  "id" TEXT NOT NULL,
  "user_id" TEXT,
  "device_id" TEXT,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "error_text" TEXT,
  "fcm_message_id" TEXT,
  "validate_only" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "push_notification_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "push_notification_logs_created_at_idx" ON "push_notification_logs"("created_at");
CREATE INDEX IF NOT EXISTS "push_notification_logs_status_created_at_idx" ON "push_notification_logs"("status", "created_at");
