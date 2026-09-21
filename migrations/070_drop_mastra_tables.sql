-- =====================================================
-- 070_drop_mastra_tables.sql
-- Drop the Mastra AI screening/match tables. They were tied to the removed
-- `@mastra/core` integration and have no TypeORM entities. Safe on databases
-- that never applied 065/066 (DROP IF EXISTS).
-- =====================================================

DROP TABLE IF EXISTS "job_matches";
DROP TABLE IF EXISTS "job_screenings";