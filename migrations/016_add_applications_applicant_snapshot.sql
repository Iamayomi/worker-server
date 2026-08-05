-- =====================================================
-- 016_add_applications_applicant_snapshot.sql
-- Adds per-application applicant snapshot columns so each
-- application carries its own applicant data (name, email,
-- phone, years of experience) independent of the talent
-- profile.
-- =====================================================

ALTER TABLE "applications"
  ADD COLUMN IF NOT EXISTS applicant_name VARCHAR(200),
  ADD COLUMN IF NOT EXISTS applicant_email VARCHAR(255),
  ADD COLUMN IF NOT EXISTS applicant_phone VARCHAR(20),
  ADD COLUMN IF NOT EXISTS years_of_experience SMALLINT;

CREATE INDEX IF NOT EXISTS idx_applications_applicant_email
  ON "applications" (applicant_email);

-- Backfill existing applications from the applicant's talent profile
-- and account email.
UPDATE "applications" a
SET
  applicant_name = TRIM(BOTH FROM CONCAT_WS(' ', tp.first_name, tp.last_name)),
  applicant_email = u.email,
  applicant_phone = tp.phone,
  years_of_experience = tp.years_of_experience
FROM "talent_profiles" tp
JOIN "users" u ON u.id = tp.user_id
WHERE a.talent_profile_id = tp.id;
