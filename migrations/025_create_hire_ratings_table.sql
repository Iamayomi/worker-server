-- =====================================================
-- 025_create_hire_ratings_table.sql
-- Quality-of-hire ratings for accepted applications
-- =====================================================

CREATE TABLE IF NOT EXISTS "hire_ratings" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL,
    job_id UUID NOT NULL,
    talent_profile_id UUID NOT NULL,
    client_profile_id UUID NOT NULL,
    rating SMALLINT NOT NULL,
    review TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_hire_ratings_application
    ON "hire_ratings" (application_id);
CREATE INDEX IF NOT EXISTS idx_hire_ratings_client
    ON "hire_ratings" (client_profile_id);
CREATE INDEX IF NOT EXISTS idx_hire_ratings_job
    ON "hire_ratings" (job_id);
CREATE INDEX IF NOT EXISTS idx_hire_ratings_talent
    ON "hire_ratings" (talent_profile_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_hire_ratings_application') THEN
    ALTER TABLE "hire_ratings" ADD CONSTRAINT fk_hire_ratings_application FOREIGN KEY (application_id) REFERENCES "applications" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_hire_ratings_job') THEN
    ALTER TABLE "hire_ratings" ADD CONSTRAINT fk_hire_ratings_job FOREIGN KEY (job_id) REFERENCES "jobs" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_hire_ratings_talent') THEN
    ALTER TABLE "hire_ratings" ADD CONSTRAINT fk_hire_ratings_talent FOREIGN KEY (talent_profile_id) REFERENCES "talent_profiles" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_hire_ratings_client') THEN
    ALTER TABLE "hire_ratings" ADD CONSTRAINT fk_hire_ratings_client FOREIGN KEY (client_profile_id) REFERENCES "client_profiles" (id) ON DELETE CASCADE;
  END IF;
END $$;
