-- =====================================================
-- 062_talent_saved_searches.sql
-- Phase 3 (3.4): employer saved talent-search criteria. Employers get an
-- in-app notification when a newly completed/updated public profile
-- matches the skills of a saved search.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

CREATE TABLE IF NOT EXISTS "talent_saved_searches" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_run_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_talent_saved_searches_user
    ON "talent_saved_searches" (user_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_talent_saved_searches_user') THEN
    ALTER TABLE "talent_saved_searches" ADD CONSTRAINT fk_talent_saved_searches_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
