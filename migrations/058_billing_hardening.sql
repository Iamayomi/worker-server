-- =====================================================
-- 058_billing_hardening.sql
-- 1. Fail closed: new subscriptions default to the FREE plan (was 'pro').
-- 2. Invoice idempotency: unique tx_ref so retried webhooks cannot create
--    duplicate invoice rows.
-- 3. Drop the unused subscription_invoices ledger. The canonical payment
--    history lives in `invoices` (see 049); `subscription_invoices` (054)
--    was never written by application code.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

ALTER TABLE IF EXISTS "subscriptions"
    ALTER COLUMN plan SET DEFAULT 'free';

CREATE UNIQUE INDEX IF NOT EXISTS uq_invoices_tx_ref
    ON "invoices" (tx_ref) WHERE tx_ref IS NOT NULL;

DROP TABLE IF EXISTS "subscription_invoices";
