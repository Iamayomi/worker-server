-- =====================================================
-- 049_add_interview_feedback_breakdown.sql
-- Add multi-criteria interview feedback breakdown:
-- per-criterion ratings + overall recommendation.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

ALTER TABLE "interviews"
    ADD COLUMN IF NOT EXISTS technical_skills_rating SMALLINT;
ALTER TABLE "interviews"
    ADD COLUMN IF NOT EXISTS communication_rating SMALLINT;
ALTER TABLE "interviews"
    ADD COLUMN IF NOT EXISTS experience_rating SMALLINT;
ALTER TABLE "interviews"
    ADD COLUMN IF NOT EXISTS culture_fit_rating SMALLINT;
ALTER TABLE "interviews"
    ADD COLUMN IF NOT EXISTS recommendation VARCHAR(20);