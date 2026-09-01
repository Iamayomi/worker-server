-- =====================================================
-- 051_create_job_risk_assessments.sql
-- Per-job risk score + signal details for scam detection.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

CREATE TABLE IF NOT EXISTS "job_risk_assessments" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL,
    client_profile_id UUID NOT NULL,
    risk_score INTEGER NOT NULL DEFAULT 0,
    risk_level VARCHAR(20) NOT NULL DEFAULT 'none',
    status VARCHAR(30) NOT NULL DEFAULT 'pass',
    signals JSONB NOT NULL DEFAULT '[]'::jsonb,
    reviewed_by UUID,
    reviewed_at TIMESTAMPTZ,
    admin_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_job_risk_assessments_job_id
    ON "job_risk_assessments" (job_id);

CREATE INDEX IF NOT EXISTS idx_job_risk_assessments_client_profile_id
    ON "job_risk_assessments" (client_profile_id);

CREATE INDEX IF NOT EXISTS idx_job_risk_assessments_status
    ON "job_risk_assessments" (status);

CREATE INDEX IF NOT EXISTS idx_job_risk_assessments_risk_level
    ON "job_risk_assessments" (risk_level);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_job_risk_job') THEN
    ALTER TABLE "job_risk_assessments" ADD CONSTRAINT fk_job_risk_job FOREIGN KEY (job_id) REFERENCES "jobs" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_job_risk_client') THEN
    ALTER TABLE "job_risk_assessments" ADD CONSTRAINT fk_job_risk_client FOREIGN KEY (client_profile_id) REFERENCES "client_profiles" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_job_risk_reviewer') THEN
    ALTER TABLE "job_risk_assessments" ADD CONSTRAINT fk_job_risk_reviewer FOREIGN KEY (reviewed_by) REFERENCES "users" (id) ON DELETE SET NULL;
  END IF;
END $$;