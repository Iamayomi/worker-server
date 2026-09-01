-- =====================================================
-- 048_rename_google_calendar_email.sql
-- Rename google_email -> google_gmail to match the
-- Google Gmail token naming convention.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'google_calendar_tokens'
          AND column_name = 'google_email'
    ) THEN
        ALTER TABLE "google_calendar_tokens"
            RENAME COLUMN google_email TO google_gmail;
    END IF;
END $$;