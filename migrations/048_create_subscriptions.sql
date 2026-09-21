-- =====================================================
-- 048_create_subscriptions.sql
-- Employer plan subscriptions (Free / Pro / Enterprise)
-- Backed by Flutterwave payment plans (recurring billing)
-- =====================================================

CREATE TABLE IF NOT EXISTS "subscriptions" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    plan VARCHAR(20) NOT NULL DEFAULT 'pro',
    status VARCHAR(20) NOT NULL DEFAULT 'trialing',
    interval VARCHAR(10) NOT NULL DEFAULT 'monthly',
    amount NUMERIC,
    currency VARCHAR(5) NOT NULL DEFAULT 'NGN',
    flw_subscription_id VARCHAR(255),
    flw_plan_id VARCHAR(255),
    tx_ref VARCHAR(255),
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
    trial_ends_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user
    ON "subscriptions" (user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status
    ON "subscriptions" (status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan
    ON "subscriptions" (plan);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_subscriptions_user') THEN
    ALTER TABLE "subscriptions" ADD CONSTRAINT fk_subscriptions_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
