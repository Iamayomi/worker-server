-- =====================================================
-- 042_add_user_reports_admin_fk.sql
-- Enforce user_reports.admin_id -> users.id (nullable reviewer)
-- Admin is optional; deleting the user nulls the reference
-- =====================================================

ALTER TABLE "user_reports"
    ADD CONSTRAINT fk_user_reports_admin FOREIGN KEY (admin_id) REFERENCES "users" (id) ON DELETE SET NULL;
