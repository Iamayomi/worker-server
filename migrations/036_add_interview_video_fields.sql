-- =====================================================
-- 036_add_interview_video_fields.sql
-- Video provider + Google Calendar event linkage for interviews
-- =====================================================

ALTER TABLE "interviews"
    ADD COLUMN IF NOT EXISTS video_provider VARCHAR(20);

ALTER TABLE "interviews"
    ADD COLUMN IF NOT EXISTS google_event_id VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_interviews_google_event
    ON "interviews" (google_event_id);
