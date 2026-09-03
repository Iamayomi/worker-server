-- =====================================================
-- 054_create_subscription_invoices.sql
-- Recurring billing transaction history for client subscriptions.
-- tx_ref / transaction_id are unique so retried webhooks are idempotent.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

CREATE TABLE IF NOT EXISTS "subscription_invoices" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    tx_ref VARCHAR(255),
    transaction_id BIGINT,
    plan VARCHAR(50) NOT NULL DEFAULT 'free',
    amount INTEGER,
    currency VARCHAR(10) NOT NULL DEFAULT 'NGN',
    status VARCHAR(50) NOT NULL DEFAULT 'success',
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_subscription_invoices_tx_ref ON "subscription_invoices" (tx_ref) WHERE tx_ref IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_subscription_invoices_transaction_id ON "subscription_invoices" (transaction_id) WHERE transaction_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_subscription_invoices_user_id ON "subscription_invoices" (user_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_subscription_invoices_user') THEN
    ALTER TABLE "subscription_invoices" ADD CONSTRAINT fk_subscription_invoices_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
