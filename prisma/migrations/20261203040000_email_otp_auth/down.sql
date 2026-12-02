-- DropForeignKey
ALTER TABLE "otp_requests" DROP CONSTRAINT IF EXISTS "otp_requests_user_id_fkey";

-- DropTable
DROP TABLE IF EXISTS "email_delivery_logs";
DROP TABLE IF EXISTS "otp_requests";

-- AlterTable
ALTER TABLE "app_refresh_tokens" DROP COLUMN IF EXISTS "replaced_by_hash";
ALTER TABLE "app_refresh_tokens" DROP COLUMN IF EXISTS "revoked_at";
ALTER TABLE "app_refresh_tokens" DROP COLUMN IF EXISTS "device_info";

-- AlterTable
ALTER TABLE "users" DROP COLUMN IF EXISTS "last_login_at";
