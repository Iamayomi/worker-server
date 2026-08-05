-- =====================================================
-- 015_add_jobs_application_method.sql
-- Adds application method columns to jobs for Easy Apply,
-- email or external-link applications.
-- =====================================================

ALTER TABLE "jobs"
  ADD COLUMN IF NOT EXISTS application_type VARCHAR(30) NOT NULL DEFAULT 'easy_apply',
  ADD COLUMN IF NOT EXISTS application_email VARCHAR(255),
  ADD COLUMN IF NOT EXISTS application_external_url VARCHAR(500);

CREATE INDEX IF NOT EXISTS idx_jobs_application_type ON "jobs" (application_type);
