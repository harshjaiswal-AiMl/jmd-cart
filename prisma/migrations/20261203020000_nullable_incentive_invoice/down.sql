-- Rollback migration for 20261203020000_nullable_incentive_invoice
-- Note: rolling back to NOT NULL requires no NULL invoice_id rows remain.
DELETE FROM "incentive_entries" WHERE "invoice_id" IS NULL;
ALTER TABLE "incentive_entries" DROP CONSTRAINT IF EXISTS "incentive_entries_invoice_id_fkey";
ALTER TABLE "incentive_entries"
  ADD CONSTRAINT "incentive_entries_invoice_id_fkey"
  FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "incentive_entries" ALTER COLUMN "invoice_id" SET NOT NULL;
