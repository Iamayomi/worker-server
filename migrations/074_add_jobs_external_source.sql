-- =====================================================
-- 074_add_jobs_external_source.sql
-- Adds source tracking columns for externally fetched jobs
-- (e.g. from JSearch, Adzuna, Jobberman) and makes
-- client_profile_id nullable so external jobs can exist
-- without a client profile.
-- =====================================================

ALTER TABLE "jobs"
  ADD COLUMN IF NOT EXISTS source VARCHAR(50),
  ADD COLUMN IF NOT EXISTS external_id VARCHAR(255),
  ADD COLUMN IF NOT EXISTS source_url VARCHAR(1000);

ALTER TABLE "jobs" ALTER COLUMN client_profile_id DROP NOT NULL;

DROP INDEX IF EXISTS idx_jobs_client_title_unique;

CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_client_title_unique
  ON "jobs" (client_profile_id, title)
  WHERE client_profile_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_source_external_id
  ON "jobs" (source, external_id)
  WHERE source IS NOT NULL AND external_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_jobs_source ON "jobs" (source);
