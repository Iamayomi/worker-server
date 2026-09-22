-- =====================================================
-- 071_create_job_alert_subscriptions.sql
-- Email-only job alert subscriptions captured from the landing page.
-- No user account required; unique per (lowercased) email.
-- =====================================================

CREATE TABLE IF NOT EXISTS "job_alert_subscriptions" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(320) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_job_alert_subscriptions_email
    ON "job_alert_subscriptions" (email);

CREATE INDEX IF NOT EXISTS idx_job_alert_subscriptions_active
    ON "job_alert_subscriptions" (active)
    WHERE active = TRUE AND deleted_at IS NULL;