-- =====================================================
-- 075_add_jobs_company_name.sql
-- Stores the company name for jobs posted outside a client profile
-- =====================================================
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS company_name varchar(255);
