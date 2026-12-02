-- Rollback migration for 20261203000000_einvoice_attempts
ALTER TABLE "einvoice_attempts" DROP CONSTRAINT IF EXISTS "einvoice_attempts_invoice_id_fkey";
DROP TABLE IF EXISTS "einvoice_attempts";

ALTER TABLE "invoices"
  DROP COLUMN IF EXISTS "einvoice_status",
  DROP COLUMN IF EXISTS "einvoice_ack_no",
  DROP COLUMN IF EXISTS "einvoice_ack_date",
  DROP COLUMN IF EXISTS "einvoice_error";
