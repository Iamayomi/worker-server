-- =====================================================
-- 063_drop_talent_outreach_tables.sql
-- Removes the talent search (headhunting) feature tables:
-- "talent_outreach" (structured employer -> talent messages) and
-- "talent_saved_searches" (saved employer talent-search criteria).
-- The feature was removed from the API and UI.
-- Idempotent: DROP TABLE IF EXISTS is safe on any database state.
-- =====================================================

DROP TABLE IF EXISTS "talent_saved_searches";
DROP TABLE IF EXISTS "talent_outreach";