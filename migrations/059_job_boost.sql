-- =====================================================
-- 059_job_boost.sql
-- Boosted job listings (Phase 1, task 1.3): `allowsBoost` plan flag now
-- gates a real feature. Boosted + unexpired jobs sort first in public
-- search. Boost lasts 30 days; clearing is explicit (unboost/close).
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

ALTER TABLE IF EXISTS "jobs"
    ADD COLUMN IF NOT EXISTS is_boosted BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE IF EXISTS "jobs"
    ADD COLUMN IF NOT EXISTS boosted_until TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_jobs_boosted
    ON "jobs" (is_boosted, boosted_until)
    WHERE is_boosted = TRUE;
