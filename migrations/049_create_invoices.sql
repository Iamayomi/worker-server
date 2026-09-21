-- =====================================================
-- 049_create_invoices.sql
-- Billing invoices for subscription payments
-- =====================================================

CREATE TABLE IF NOT EXISTS "invoices" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    subscription_id UUID,
    tx_ref VARCHAR(255),
    flw_transaction_id VARCHAR(255),
    plan VARCHAR(20) NOT NULL,
    amount NUMERIC,
    currency VARCHAR(5) NOT NULL DEFAULT 'NGN',
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_invoices_user
    ON "invoices" (user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_subscription
    ON "invoices" (subscription_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status
    ON "invoices" (status);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_invoices_user') THEN
    ALTER TABLE "invoices" ADD CONSTRAINT fk_invoices_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_invoices_subscription') THEN
    ALTER TABLE "invoices" ADD CONSTRAINT fk_invoices_subscription FOREIGN KEY (subscription_id) REFERENCES "subscriptions" (id) ON DELETE SET NULL;
  END IF;
END $$;
