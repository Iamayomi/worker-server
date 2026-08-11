-- =====================================================
-- 044_add_notifications_user_fk.sql
-- Enforce notifications.userId -> users.id
-- Remove rows referencing deleted users, then enforce
-- =====================================================

DELETE FROM "notifications"
WHERE "userId" NOT IN (SELECT id FROM "users");

ALTER TABLE "notifications"
    ADD CONSTRAINT fk_notifications_user FOREIGN KEY ("userId") REFERENCES "users" (id) ON DELETE CASCADE;
