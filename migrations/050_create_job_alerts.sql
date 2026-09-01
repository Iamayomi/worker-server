-- =====================================================
-- 050_create_job_alerts.sql
-- Talent job-alert subscriptions: role/location/salary/skills filters
-- that trigger notifications when a matching job is published.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

CREATE TABLE IF NOT EXISTS "job_alerts" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    role VARCHAR(255),
    location VARCHAR(255),
    country VARCHAR(100),
    salary_min INTEGER,
    currency VARCHAR(10),
    skills JSONB NOT NULL DEFAULT '[]'::jsonb,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_job_alerts_user_id ON "job_alerts" (user_id);
CREATE INDEX IF NOT EXISTS idx_job_alerts_active ON "job_alerts" (active) WHERE active = TRUE;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_job_alerts_user') THEN
    ALTER TABLE "job_alerts" ADD CONSTRAINT fk_job_alerts_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;