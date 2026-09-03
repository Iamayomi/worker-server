-- =====================================================
-- 021_create_content_reports_table.sql
-- Users can report content; admins review and remove inappropriate content
-- =====================================================

CREATE TABLE IF NOT EXISTS "content_reports" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL,
    target_type VARCHAR(30) NOT NULL,
    target_id UUID NOT NULL,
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

-- A user may file only one open report per target content
CREATE UNIQUE INDEX IF NOT EXISTS idx_content_reports_active_unique
    ON "content_reports" (reporter_id, target_type, target_id)
    WHERE status IN ('pending', 'under_review');

CREATE INDEX IF NOT EXISTS idx_content_reports_reporter_id ON "content_reports" (reporter_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_target ON "content_reports" (target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_status ON "content_reports" (status);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_content_reports_reporter') THEN
    ALTER TABLE "content_reports" ADD CONSTRAINT fk_content_reports_reporter FOREIGN KEY (reporter_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_content_reports_admin') THEN
    ALTER TABLE "content_reports" ADD CONSTRAINT fk_content_reports_admin FOREIGN KEY (admin_id) REFERENCES "users" (id) ON DELETE SET NULL;
  END IF;
END $$;
