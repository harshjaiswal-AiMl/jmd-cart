-- AlterTable
ALTER TABLE "invoices"
  ADD COLUMN IF NOT EXISTS "einvoice_status" TEXT,
  ADD COLUMN IF NOT EXISTS "einvoice_ack_no" TEXT,
  ADD COLUMN IF NOT EXISTS "einvoice_ack_date" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "einvoice_error" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "einvoice_attempts" (
  "id" TEXT NOT NULL,
  "invoice_id" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "idempotency_key" TEXT,
  "request_payload" JSONB,
  "response_payload" JSONB,
  "http_status" INTEGER,
  "error_message" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "einvoice_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "einvoice_attempts_invoice_id_created_at_idx" ON "einvoice_attempts"("invoice_id", "created_at");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'einvoice_attempts_invoice_id_fkey'
  ) THEN
    ALTER TABLE "einvoice_attempts"
      ADD CONSTRAINT "einvoice_attempts_invoice_id_fkey"
      FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
