-- =====================================================
-- 052_optimize_jobs_indexes_search.sql
-- Performance indexes for the hottest job queries:
--   * Public list (status = 'published' AND expires_at > NOW())
--   * Newest / salary ordering
--   * ILIKE substring search on title/description/skills via pg_trgm
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

-- Enable trigram extension for ILIKE '%...%' search acceleration.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Composite index covering the public, non-expired listing filter.
-- Postgres reads this index for `status = 'published' AND expires_at > NOW()`
-- instead of filtering the standalone `status` index by residue scan.
CREATE INDEX IF NOT EXISTS idx_jobs_status_expires_at
    ON "jobs" (status, expires_at);

-- Cover ORDER BY created_at DESC (newest-listing default sort) alongside the
-- status filter, avoiding a filesort over the whole filtered set.
CREATE INDEX IF NOT EXISTS idx_jobs_status_created_at
    ON "jobs" (status, created_at DESC);

-- Empty-skill / salary-sort support (public "salary" sort).
CREATE INDEX IF NOT EXISTS idx_jobs_salary_sort
    ON "jobs" (salary_max DESC, salary_min DESC, created_at DESC);

-- Trigram indexes so `title ILIKE '%term%'` / description / skills searches
-- use a GIN index scan rather than a sequential scan over large text columns.
CREATE INDEX IF NOT EXISTS idx_jobs_title_trgm
    ON "jobs" USING GIN (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_jobs_description_trgm
    ON "jobs" USING GIN (description gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_jobs_skills_required_trgm
    ON "jobs" USING GIN (skills_required gin_trgm_ops);

-- Location is searched with `location ILIKE '%term%'`.
CREATE INDEX IF NOT EXISTS idx_jobs_location_trgm
    ON "jobs" USING GIN (location gin_trgm_ops);

-- Guide the planner on the recommend query's published + non-expired base set.
CREATE INDEX IF NOT EXISTS idx_jobs_status_expires_at_client
    ON "jobs" (status, expires_at, client_profile_id);
