-- =====================================================
-- 033_create_interviews.sql
-- Interviews + interview event timeline
-- =====================================================

CREATE TABLE IF NOT EXISTS "interviews" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL,
    job_id UUID NOT NULL,
    company_id UUID NOT NULL,
    candidate_id UUID NOT NULL,
    type VARCHAR(30) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'invited',
    scheduled_at TIMESTAMPTZ NOT NULL,
    timezone VARCHAR(64) NOT NULL DEFAULT 'UTC',
    duration_minutes SMALLINT NOT NULL DEFAULT 60,
    meeting_link VARCHAR(500),
    location VARCHAR(500),
    rating SMALLINT,
    feedback TEXT,
    reschedule_count SMALLINT NOT NULL DEFAULT 0,
    proposed_reschedule_at TIMESTAMPTZ,
    reschedule_requested_at TIMESTAMPTZ,
    reminder_job_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_interviews_application
    ON "interviews" (application_id);
CREATE INDEX IF NOT EXISTS idx_interviews_job
    ON "interviews" (job_id);
CREATE INDEX IF NOT EXISTS idx_interviews_company
    ON "interviews" (company_id);
CREATE INDEX IF NOT EXISTS idx_interviews_candidate
    ON "interviews" (candidate_id);
CREATE INDEX IF NOT EXISTS idx_interviews_status
    ON "interviews" (status);
CREATE INDEX IF NOT EXISTS idx_interviews_scheduled_at
    ON "interviews" (scheduled_at);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_interviews_application') THEN
    ALTER TABLE "interviews" ADD CONSTRAINT fk_interviews_application FOREIGN KEY (application_id) REFERENCES "applications" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_interviews_job') THEN
    ALTER TABLE "interviews" ADD CONSTRAINT fk_interviews_job FOREIGN KEY (job_id) REFERENCES "jobs" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_interviews_company') THEN
    ALTER TABLE "interviews" ADD CONSTRAINT fk_interviews_company FOREIGN KEY (company_id) REFERENCES "client_profiles" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_interviews_candidate') THEN
    ALTER TABLE "interviews" ADD CONSTRAINT fk_interviews_candidate FOREIGN KEY (candidate_id) REFERENCES "talent_profiles" (id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "interview_events" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    interview_id UUID NOT NULL,
    event_type VARCHAR(30) NOT NULL,
    from_status VARCHAR(20),
    to_status VARCHAR(20),
    actor_id UUID,
    actor_role VARCHAR(30),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_interview_events_interview_created
    ON "interview_events" (interview_id, created_at);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_interview_events_interview') THEN
    ALTER TABLE "interview_events" ADD CONSTRAINT fk_interview_events_interview FOREIGN KEY (interview_id) REFERENCES "interviews" (id) ON DELETE CASCADE;
  END IF;
END $$;
