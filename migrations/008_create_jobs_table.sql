-- =====================================================
-- 008_create_jobs_table.sql
-- Jobs listing table owned by client profiles
-- =====================================================

CREATE TABLE IF NOT EXISTS "jobs" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_profile_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100),
    employment_type VARCHAR(50) NOT NULL,
    work_preference VARCHAR(50) NOT NULL,
    location VARCHAR(255) NOT NULL,
    country VARCHAR(100),
    salary_min NUMERIC(12,2),
    salary_max NUMERIC(12,2),
    currency VARCHAR(3),
    skills_required TEXT[] NOT NULL DEFAULT '{}',
    experience_required VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_client_title_unique
    ON "jobs" (client_profile_id, title);

CREATE INDEX IF NOT EXISTS idx_jobs_client_profile_id ON "jobs" (client_profile_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON "jobs" (status);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON "jobs" (category);
CREATE INDEX IF NOT EXISTS idx_jobs_employment_type ON "jobs" (employment_type);
CREATE INDEX IF NOT EXISTS idx_jobs_work_preference ON "jobs" (work_preference);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON "jobs" (created_at);
