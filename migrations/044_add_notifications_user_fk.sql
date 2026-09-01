-- =====================================================
-- 044_add_notifications_user_fk.sql
-- Enforce notifications.user_id -> users.id
-- Remove rows referencing deleted users, then enforce
-- =====================================================

DELETE FROM "notifications"
WHERE "user_id" NOT IN (SELECT id FROM "users");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_notifications_user') THEN
    ALTER TABLE "notifications" ADD CONSTRAINT fk_notifications_user FOREIGN KEY ("user_id") REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
