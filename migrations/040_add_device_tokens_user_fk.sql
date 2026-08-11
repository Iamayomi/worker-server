-- =====================================================
-- 040_add_device_tokens_user_fk.sql
-- Enforce device_tokens.user_id -> users.id
-- Device tokens belong to a user; deleting the user cascades
-- =====================================================

ALTER TABLE "device_tokens"
    ADD CONSTRAINT fk_device_tokens_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
