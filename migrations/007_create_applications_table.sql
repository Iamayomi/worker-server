CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL,
  talent_profile_id UUID NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  cover_letter TEXT,
  proposed_rate DECIMAL(12, 2),
  currency VARCHAR(3),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_applications_job_talent ON applications(job_id, talent_profile_id);
CREATE INDEX idx_applications_status ON applications(status);
