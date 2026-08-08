-- =====================================================
-- 031_remove_jobs_slug.sql
-- Removes the slug column and its indexes from jobs.
-- Jobs are now identified by UUID id in public URLs.
-- =====================================================

DROP INDEX IF EXISTS idx_jobs_slug_unique;
DROP INDEX IF EXISTS idx_jobs_slug;

ALTER TABLE "jobs" DROP COLUMN IF EXISTS slug;
