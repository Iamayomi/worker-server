-- =====================================================
-- 019_create_user_blocks_table.sql
-- Users can block other users from contacting them
-- =====================================================

CREATE TABLE IF NOT EXISTS "user_blocks" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blocker_id UUID NOT NULL,
    blocked_id UUID NOT NULL,
    reason VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

-- A user may block a given user only once
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_blocks_pair_unique
    ON "user_blocks" (blocker_id, blocked_id);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker_id ON "user_blocks" (blocker_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked_id ON "user_blocks" (blocked_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_blocks_blocker') THEN
    ALTER TABLE "user_blocks" ADD CONSTRAINT fk_user_blocks_blocker FOREIGN KEY (blocker_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_blocks_blocked') THEN
    ALTER TABLE "user_blocks" ADD CONSTRAINT fk_user_blocks_blocked FOREIGN KEY (blocked_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
