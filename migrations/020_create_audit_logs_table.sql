-- =====================================================
-- 020_create_audit_logs_table.sql
-- Tracks all admin actions, security events and system changes
-- =====================================================

CREATE TABLE IF NOT EXISTS "audit_logs" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID,
    actor_email VARCHAR(255),
    action VARCHAR(50) NOT NULL,
    target_type VARCHAR(30) NOT NULL,
    target_id UUID,
    severity VARCHAR(20) NOT NULL DEFAULT 'info',
    ip_address VARCHAR(64),
    user_agent TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON "audit_logs" (actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON "audit_logs" (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON "audit_logs" (target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_severity ON "audit_logs" (severity);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON "audit_logs" (created_at);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_audit_logs_actor') THEN
    ALTER TABLE "audit_logs" ADD CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_id) REFERENCES "users" (id) ON DELETE SET NULL;
  END IF;
END $$;
