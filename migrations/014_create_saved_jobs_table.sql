-- =====================================================
-- 014_create_saved_jobs_table.sql
-- Talent bookmarks of job listings
-- =====================================================

CREATE TABLE IF NOT EXISTS "saved_jobs" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    talent_profile_id UUID NOT NULL,
    job_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

-- A talent may save a given job only once
CREATE UNIQUE INDEX IF NOT EXISTS idx_saved_jobs_talent_job_unique
    ON "saved_jobs" (talent_profile_id, job_id);

CREATE INDEX IF NOT EXISTS idx_saved_jobs_talent_profile_id ON "saved_jobs" (talent_profile_id);
CREATE INDEX IF NOT EXISTS idx_saved_jobs_job_id ON "saved_jobs" (job_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_saved_jobs_job') THEN
    ALTER TABLE "saved_jobs" ADD CONSTRAINT fk_saved_jobs_job FOREIGN KEY (job_id) REFERENCES "jobs" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_saved_jobs_talent_profile') THEN
    ALTER TABLE "saved_jobs" ADD CONSTRAINT fk_saved_jobs_talent_profile FOREIGN KEY (talent_profile_id) REFERENCES "talent_profiles" (id) ON DELETE CASCADE;
  END IF;
END $$;
