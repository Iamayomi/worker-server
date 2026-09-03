-- Add BaseEntity columns (deleted_at) to tables that lack them,
-- and align notification/otp timestamp columns with BaseEntity naming.
-- Idempotent: runs safely on already-migrated databases.

ALTER TABLE account_links ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE device_tokens ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE fraud_signals ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE hire_ratings ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- Align legacy camelCase timestamp columns to snake_case only when the old
-- name still exists (RENAME COLUMN has no IF EXISTS in PostgreSQL).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'createdAt')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'created_at') THEN
    ALTER TABLE notifications RENAME COLUMN "createdAt" TO created_at;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'updatedAt')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'updated_at') THEN
    ALTER TABLE notifications RENAME COLUMN "updatedAt" TO updated_at;
  END IF;
  ALTER TABLE notifications ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'createdAt')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'created_at') THEN
    ALTER TABLE otp_codes RENAME COLUMN "createdAt" TO created_at;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'updatedAt')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'otp_codes' AND column_name = 'updated_at') THEN
    ALTER TABLE otp_codes RENAME COLUMN "updatedAt" TO updated_at;
  END IF;
  ALTER TABLE otp_codes ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
END $$;
