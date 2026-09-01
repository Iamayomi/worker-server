-- =====================================================
-- 056_add_billing_query_indexes.sql
-- Adds indexes that back the hot billing query paths:
--   1. subscriptions.trial_ends_at   -> the every-6h expired-trial downgrade
--      scan (status='trialing' AND trial_ends_at < now()).
--   2. subscription_invoices (user_id, created_at) -> the paginated invoice
--      list (WHERE user_id = ? ORDER BY created_at DESC), letting Postgres
--      serve the sort straight off the index instead of a separate sort.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_subscriptions_trial_ends_at
    ON "subscriptions" (trial_ends_at)
    WHERE trial_ends_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_subscription_invoices_user_created
    ON "subscription_invoices" (user_id, created_at DESC);
