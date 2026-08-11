-- =====================================================
-- 047_normalize_notification_otp_columns.sql
-- Normalize mixed-case (camelCase) columns on notifications,
-- otp_codes, and notification_preferences to snake_case so the
-- physical schema matches the schema-wide convention and the
-- TypeORM entities (BaseEntity contract).
--
-- PostgreSQL auto-propagates RENAME COLUMN to dependent indexes
-- and foreign-key constraints.
-- =====================================================

-- notifications
ALTER TABLE "notifications" RENAME COLUMN "userId" TO user_id;
ALTER TABLE "notifications" RENAME COLUMN "emailId" TO email_id;
ALTER TABLE "notifications" RENAME COLUMN "sentAt" TO sent_at;
ALTER TABLE "notifications" RENAME COLUMN "readAt" TO read_at;
ALTER TABLE "notifications" RENAME COLUMN "templateName" TO template_name;

-- otp_codes
ALTER TABLE "otp_codes" RENAME COLUMN "userId" TO user_id;
ALTER TABLE "otp_codes" RENAME COLUMN "maxAttempts" TO max_attempts;
ALTER TABLE "otp_codes" RENAME COLUMN "expiresAt" TO expires_at;
ALTER TABLE "otp_codes" RENAME COLUMN "verifiedAt" TO verified_at;

-- notification_preferences.version is not mapped by any entity
-- (BaseEntity has no @VersionColumn); drop the dead column.
ALTER TABLE "notification_preferences" DROP COLUMN IF EXISTS version;
