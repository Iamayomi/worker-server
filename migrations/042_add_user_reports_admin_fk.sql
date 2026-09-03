-- =====================================================
-- 042_add_user_reports_admin_fk.sql
-- Enforce user_reports.admin_id -> users.id (nullable reviewer)
-- Admin is optional; deleting the user nulls the reference
-- =====================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_reports_admin') THEN
    ALTER TABLE "user_reports" ADD CONSTRAINT fk_user_reports_admin FOREIGN KEY (admin_id) REFERENCES "users" (id) ON DELETE SET NULL;
  END IF;
END $$;
