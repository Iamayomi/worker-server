-- =====================================================
-- 023_create_fraud_signals_table.sql
-- Automated + manual suspicious-activity signals with severity scoring
-- =====================================================

CREATE TABLE IF NOT EXISTS "fraud_signals" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    signal_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'low',
    status VARCHAR(20) NOT NULL DEFAULT 'open',
    description TEXT,
    metadata JSONB,
    ip_address VARCHAR(64),
    device_info TEXT,
    reviewed_by UUID,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_fraud_signals_user_id ON "fraud_signals" (user_id);
CREATE INDEX IF NOT EXISTS idx_fraud_signals_signal_type ON "fraud_signals" (signal_type);
CREATE INDEX IF NOT EXISTS idx_fraud_signals_severity ON "fraud_signals" (severity);
CREATE INDEX IF NOT EXISTS idx_fraud_signals_status ON "fraud_signals" (status);
CREATE INDEX IF NOT EXISTS idx_fraud_signals_created_at ON "fraud_signals" (created_at);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_fraud_signals_user') THEN
    ALTER TABLE "fraud_signals" ADD CONSTRAINT fk_fraud_signals_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_fraud_signals_reviewer') THEN
    ALTER TABLE "fraud_signals" ADD CONSTRAINT fk_fraud_signals_reviewer FOREIGN KEY (reviewed_by) REFERENCES "users" (id) ON DELETE SET NULL;
  END IF;
END $$;
