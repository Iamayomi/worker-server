-- =====================================================
-- 027_add_user_avatar_url.sql
-- users.avatar_url (profile picture from /settings upload)
-- =====================================================

ALTER TABLE "users"
    ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(2048);
