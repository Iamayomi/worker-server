-- =====================================================
-- 026_add_job_cost_and_user_analytics_opt_in.sql
-- Jobs.cost (cost per hire) + users.analytics_email_opt_in
-- =====================================================

ALTER TABLE "jobs"
    ADD COLUMN IF NOT EXISTS cost NUMERIC(12, 2);

ALTER TABLE "users"
    ADD COLUMN IF NOT EXISTS analytics_email_opt_in BOOLEAN NOT NULL DEFAULT FALSE;
