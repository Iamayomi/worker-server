-- =====================================================
-- 017_create_notification_preferences_table.sql
-- Per-user notification delivery preferences (category x channel)
-- =====================================================

CREATE TABLE IF NOT EXISTS "notification_preferences" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

-- A user may have at most one preferences row
CREATE UNIQUE INDEX IF NOT EXISTS idx_notification_preferences_user_unique
    ON "notification_preferences" (user_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_notification_preferences_user') THEN
    ALTER TABLE "notification_preferences" ADD CONSTRAINT fk_notification_preferences_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
