-- =====================================================
-- 034_create_interview_participants.sql
-- Interview participants (multi-talent + client panel)
-- Supports one interview session with several candidates
-- and multiple client team members.
-- =====================================================

CREATE TABLE IF NOT EXISTS "interview_participants" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    interview_id UUID NOT NULL,
    party VARCHAR(20) NOT NULL,
    profile_id UUID NOT NULL,
    rsvp_status VARCHAR(20) NOT NULL DEFAULT 'invited',
    note TEXT,
    responded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT uq_interview_participant UNIQUE (interview_id, party, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_interview_participants_interview
    ON "interview_participants" (interview_id);
CREATE INDEX IF NOT EXISTS idx_interview_participants_profile
    ON "interview_participants" (profile_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_interview_participants_interview') THEN
    ALTER TABLE "interview_participants" ADD CONSTRAINT fk_interview_participants_interview FOREIGN KEY (interview_id) REFERENCES "interviews" (id) ON DELETE CASCADE;
  END IF;
END $$;
