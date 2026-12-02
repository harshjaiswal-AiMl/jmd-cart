-- AlterTable: allow standalone manual incentive adjustments without a dummy invoice_id
ALTER TABLE "incentive_entries" ALTER COLUMN "invoice_id" DROP NOT NULL;

-- Drop old Cascade FK and recreate as ON DELETE SET NULL
ALTER TABLE "incentive_entries" DROP CONSTRAINT IF EXISTS "incentive_entries_invoice_id_fkey";
ALTER TABLE "incentive_entries"
  ADD CONSTRAINT "incentive_entries_invoice_id_fkey"
  FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Clean up any historical dummy-linked manual adjustments
UPDATE "incentive_entries"
SET "invoice_id" = NULL
WHERE "type" = 'ADJUSTMENT' AND "trigger_event" = 'MANUAL_ADJUSTMENT';
