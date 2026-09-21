-- =====================================================
-- 061_talent_outreach.sql
-- Phase 3 (3.3): structured employer -> talent outreach ("interest"
-- messages). Templated content (role, salary range, work preference),
-- rate-limited per month by plan (Pro 50, Enterprise unlimited).
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

CREATE TABLE IF NOT EXISTS "talent_outreach" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_user_id UUID NOT NULL,
    talent_user_id UUID NOT NULL,
    talent_profile_id UUID NOT NULL,
    role_title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    salary_min NUMERIC,
    salary_max NUMERIC,
    salary_currency VARCHAR(5) NOT NULL DEFAULT 'NGN',
    work_preference VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'sent',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_talent_outreach_client
    ON "talent_outreach" (client_user_id);
CREATE INDEX IF NOT EXISTS idx_talent_outreach_talent
    ON "talent_outreach" (talent_user_id);
CREATE INDEX IF NOT EXISTS idx_talent_outreach_profile
    ON "talent_outreach" (talent_profile_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_talent_outreach_client') THEN
    ALTER TABLE "talent_outreach" ADD CONSTRAINT fk_talent_outreach_client FOREIGN KEY (client_user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_talent_outreach_talent') THEN
    ALTER TABLE "talent_outreach" ADD CONSTRAINT fk_talent_outreach_talent FOREIGN KEY (talent_user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_talent_outreach_profile') THEN
    ALTER TABLE "talent_outreach" ADD CONSTRAINT fk_talent_outreach_profile FOREIGN KEY (talent_profile_id) REFERENCES "talent_profiles" (id) ON DELETE CASCADE;
  END IF;
END $$;
