-- =====================================================
-- 060_talent_search_fields.sql
-- Phase 3 (3.1): advanced talent-search filters. Salary expectations,
-- availability date, open-to-work flag and last-active tracking on
-- talent profiles. Talent edits these from their profile page.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

ALTER TABLE IF EXISTS "talent_profiles"
    ADD COLUMN IF NOT EXISTS salary_min NUMERIC,
    ADD COLUMN IF NOT EXISTS salary_max NUMERIC,
    ADD COLUMN IF NOT EXISTS salary_currency VARCHAR(5) DEFAULT 'NGN',
    ADD COLUMN IF NOT EXISTS availability_date DATE,
    ADD COLUMN IF NOT EXISTS open_to_work BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ;

-- Backfill activity from account creation so sorting works immediately.
UPDATE "talent_profiles"
SET last_active_at = created_at
WHERE last_active_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_talent_profiles_open_to_work
    ON "talent_profiles" (open_to_work)
    WHERE open_to_work = TRUE;

CREATE INDEX IF NOT EXISTS idx_talent_profiles_last_active
    ON "talent_profiles" (last_active_at DESC);
