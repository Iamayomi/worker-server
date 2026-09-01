-- =====================================================
-- 018_create_user_reports_table.sql
-- Users can report other users; reports are reviewed by admins
-- =====================================================

CREATE TABLE IF NOT EXISTS "user_reports" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL,
    reported_id UUID NOT NULL,
    reason VARCHAR(50) NOT NULL,
    description TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    action_taken VARCHAR(30) NOT NULL DEFAULT 'none',
    admin_id UUID,
    admin_note TEXT,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

-- A user may file only one open (non-resolved/dismissed) report per reported user
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_reports_active_unique
    ON "user_reports" (reporter_id, reported_id)
    WHERE status IN ('pending', 'under_review');

CREATE INDEX IF NOT EXISTS idx_user_reports_reporter_id ON "user_reports" (reporter_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_reported_id ON "user_reports" (reported_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_status ON "user_reports" (status);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_reports_reporter') THEN
    ALTER TABLE "user_reports" ADD CONSTRAINT fk_user_reports_reporter FOREIGN KEY (reporter_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_reports_reported') THEN
    ALTER TABLE "user_reports" ADD CONSTRAINT fk_user_reports_reported FOREIGN KEY (reported_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
