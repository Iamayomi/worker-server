-- =====================================================
-- 032_create_talent_profile_entries.sql
-- Talent work experience, education and certification lists
-- Each entry belongs to a talent profile.
-- =====================================================

CREATE TABLE IF NOT EXISTS "work_experiences" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    talent_profile_id UUID NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    role VARCHAR(255) NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_work_experiences_talent_profile
    ON "work_experiences" ("talent_profile_id", "start_date");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_work_experiences_talent_profile') THEN
    ALTER TABLE "work_experiences" ADD CONSTRAINT fk_work_experiences_talent_profile FOREIGN KEY ("talent_profile_id") REFERENCES "talent_profiles" ("id") ON DELETE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "educations" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    talent_profile_id UUID NOT NULL,
    institution VARCHAR(255) NOT NULL,
    degree VARCHAR(255) NOT NULL,
    field_of_study VARCHAR(255),
    start_date DATE NOT NULL,
    end_date DATE,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    grade VARCHAR(100),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_educations_talent_profile
    ON "educations" ("talent_profile_id", "start_date");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_educations_talent_profile') THEN
    ALTER TABLE "educations" ADD CONSTRAINT fk_educations_talent_profile FOREIGN KEY ("talent_profile_id") REFERENCES "talent_profiles" ("id") ON DELETE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "certifications" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    talent_profile_id UUID NOT NULL,
    name VARCHAR(255) NOT NULL,
    issuer VARCHAR(255) NOT NULL,
    issue_date DATE NOT NULL,
    expiry_date DATE,
    credential_url VARCHAR(500),
    credential_id VARCHAR(255),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_certifications_talent_profile
    ON "certifications" ("talent_profile_id", "issue_date");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_certifications_talent_profile') THEN
    ALTER TABLE "certifications" ADD CONSTRAINT fk_certifications_talent_profile FOREIGN KEY ("talent_profile_id") REFERENCES "talent_profiles" ("id") ON DELETE CASCADE;
  END IF;
END $$;
