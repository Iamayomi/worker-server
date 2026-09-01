-- =====================================================
-- 055_create_webhook_receipts.sql
-- Deduplication ledger for Flutterwave webhook events.
-- transaction_id / event fingerprint is unique so retried deliveries are no-ops.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

CREATE TABLE IF NOT EXISTS "webhook_receipts" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id BIGINT,
    tx_ref VARCHAR(255),
    event_type VARCHAR(100) NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(50) NOT NULL DEFAULT 'processed',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_webhook_receipts_tx_ref ON "webhook_receipts" (tx_ref) WHERE tx_ref IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_webhook_receipts_transaction_id ON "webhook_receipts" (transaction_id) WHERE transaction_id IS NOT NULL;
