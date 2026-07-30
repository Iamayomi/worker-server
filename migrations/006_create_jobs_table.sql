CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_profile_id UUID NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  employment_type VARCHAR(20) NOT NULL,
  work_preference VARCHAR(20) NOT NULL,
  location VARCHAR(255) NOT NULL,
  salary_min DECIMAL(12, 2),
  salary_max DECIMAL(12, 2),
  currency VARCHAR(3),
  skills_required TEXT[] NOT NULL,
  experience_required VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_jobs_client_profile_id ON jobs(client_profile_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_employment_type ON jobs(employment_type);
