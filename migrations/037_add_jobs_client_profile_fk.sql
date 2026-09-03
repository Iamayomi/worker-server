-- =====================================================
-- 037_add_jobs_client_profile_fk.sql
-- Enforce jobs.client_profile_id -> client_profiles.id
-- Jobs belong to a client profile; deleting the profile cascades
-- =====================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_jobs_client_profile') THEN
    ALTER TABLE "jobs" ADD CONSTRAINT fk_jobs_client_profile FOREIGN KEY (client_profile_id) REFERENCES "client_profiles" (id) ON DELETE CASCADE;
  END IF;
END $$;
