-- =====================================================
-- 043_add_users_invited_by_fk.sql
-- Enforce users.invited_by -> users.id (self-reference, nullable)
-- Inviter is optional; deleting the inviter nulls the reference
-- =====================================================

ALTER TABLE "users"
    ADD CONSTRAINT fk_users_invited_by FOREIGN KEY (invited_by) REFERENCES "users" (id) ON DELETE SET NULL;
