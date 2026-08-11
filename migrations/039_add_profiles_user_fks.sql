-- =====================================================
-- 039_add_profiles_user_fks.sql
-- Enforce talent_profiles.user_id / client_profiles.user_id -> users.id
-- Profiles are owned by a user; deleting the user cascades
-- =====================================================

ALTER TABLE "talent_profiles"
    ADD CONSTRAINT fk_talent_profiles_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;

ALTER TABLE "client_profiles"
    ADD CONSTRAINT fk_client_profiles_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
