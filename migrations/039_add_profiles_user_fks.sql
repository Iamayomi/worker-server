-- =====================================================
-- 039_add_profiles_user_fks.sql
-- Enforce talent_profiles.user_id / client_profiles.user_id -> users.id
-- Profiles are owned by a user; deleting the user cascades
-- =====================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_talent_profiles_user') THEN
    ALTER TABLE "talent_profiles" ADD CONSTRAINT fk_talent_profiles_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_client_profiles_user') THEN
    ALTER TABLE "client_profiles" ADD CONSTRAINT fk_client_profiles_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
