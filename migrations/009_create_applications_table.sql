-- =====================================================
-- 009_create_applications_table.sql
-- Job applications + application event history
-- =====================================================

CREATE TABLE IF NOT EXISTS "applications" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL,
    talent_profile_id UUID NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'applied',
    cover_letter TEXT,
    proposed_rate NUMERIC(12,2),
    currency VARCHAR(3),
    client_note TEXT,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

-- A talent may apply to a job only once
CREATE UNIQUE INDEX IF NOT EXISTS idx_applications_job_talent_unique
    ON "applications" (job_id, talent_profile_id);

CREATE INDEX IF NOT EXISTS idx_applications_job_talent ON "applications" (job_id, talent_profile_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON "applications" (status);
CREATE INDEX IF NOT EXISTS idx_applications_talent_profile_id ON "applications" (talent_profile_id);

CREATE TABLE IF NOT EXISTS "application_events" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL,
    from_status VARCHAR(30),
    to_status VARCHAR(30) NOT NULL,
    actor_id UUID,
    actor_role VARCHAR(30),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_application_events_application_created
    ON "application_events" (application_id, created_at);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_applications_job') THEN
    ALTER TABLE "applications" ADD CONSTRAINT fk_applications_job FOREIGN KEY (job_id) REFERENCES "jobs" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_applications_talent_profile') THEN
    ALTER TABLE "applications" ADD CONSTRAINT fk_applications_talent_profile FOREIGN KEY (talent_profile_id) REFERENCES "talent_profiles" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_application_events_application') THEN
    ALTER TABLE "application_events" ADD CONSTRAINT fk_application_events_application FOREIGN KEY (application_id) REFERENCES "applications" (id) ON DELETE CASCADE;
  END IF;
END $$;
