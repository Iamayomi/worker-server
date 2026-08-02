-- =====================================================
-- 010_add_talent_profile_visibility.sql
-- Adds profile visibility column to talent_profiles
-- =====================================================

ALTER TABLE "talent_profiles"
    ADD COLUMN IF NOT EXISTS visibility VARCHAR(20) NOT NULL DEFAULT 'public';

CREATE INDEX IF NOT EXISTS idx_talent_profiles_visibility
    ON "talent_profiles" (visibility);
