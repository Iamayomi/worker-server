-- =====================================================
-- 047_normalize_notification_otp_columns.sql
-- Normalize mixed-case (camelCase) columns on notifications,
-- otp_codes, and notification_preferences to snake_case so the
-- physical schema matches the schema-wide convention and the
-- TypeORM entities (BaseEntity contract).
--
-- PostgreSQL auto-propagates RENAME COLUMN to dependent indexes
-- and foreign-key constraints.
--
-- Idempotent: each RENAME runs only while the old column name
-- still exists and the new name is not yet present, so the file
-- re-runs safely on every boot.
-- =====================================================

-- notifications
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'userId')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'user_id') THEN
    ALTER TABLE "notifications" RENAME COLUMN "userId" TO user_id;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'emailId')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'email_id') THEN
    ALTER TABLE "notifications" RENAME COLUMN "emailId" TO email_id;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'sentAt')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'sent_at') THEN
    ALTER TABLE "notifications" RENAME COLUMN "sentAt" TO sent_at;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'readAt')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'read_at') THEN
    ALTER TABLE "notifications" RENAME COLUMN "readAt" TO read_at;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'templateName')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'template_name') THEN
    ALTER TABLE "notifications" RENAME COLUMN "templateName" TO template_name;
  END IF;
END $$;

-- otp_codes
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'userId')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'user_id') THEN
    ALTER TABLE "otp_codes" RENAME COLUMN "userId" TO user_id;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'maxAttempts')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'max_attempts') THEN
    ALTER TABLE "otp_codes" RENAME COLUMN "maxAttempts" TO max_attempts;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'expiresAt')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'expires_at') THEN
    ALTER TABLE "otp_codes" RENAME COLUMN "expiresAt" TO expires_at;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'verifiedAt')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'verified_at') THEN
    ALTER TABLE "otp_codes" RENAME COLUMN "verifiedAt" TO verified_at;
  END IF;
END $$;

-- notification_preferences.version is not mapped by any entity
-- (BaseEntity has no @VersionColumn); drop the dead column.
ALTER TABLE "notification_preferences" DROP COLUMN IF EXISTS version;
