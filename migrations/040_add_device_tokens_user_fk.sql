-- =====================================================
-- 040_add_device_tokens_user_fk.sql
-- Enforce device_tokens.user_id -> users.id
-- Device tokens belong to a user; deleting the user cascades
-- =====================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_device_tokens_user') THEN
    ALTER TABLE "device_tokens" ADD CONSTRAINT fk_device_tokens_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
