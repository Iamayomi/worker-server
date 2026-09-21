-- =====================================================
-- 068_create_user_badges.sql
-- Split the Verified badge out of user_verifications into its own table and
-- rename the document-verification table to user_documents.
--   user_documents = the free document-verification gate
--   user_badges    = the paid badge display layer, renewable monthly (30d)
-- Existing badge data is backfilled, then the old badge_* columns are dropped
-- from user_documents so each concern owns its own table.
-- =====================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_verifications')
     AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_documents') THEN
    EXECUTE 'ALTER TABLE "user_verifications" RENAME TO "user_documents"';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "user_badges" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE,
    tier VARCHAR(10) NOT NULL DEFAULT 'none',
    status VARCHAR(10) NOT NULL DEFAULT 'none',
    tx_ref VARCHAR(255),
    purchased_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_user_badges_status
    ON "user_badges" (status) WHERE status IN ('active', 'pending');

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_badges_user') THEN
    ALTER TABLE "user_badges"
      ADD CONSTRAINT fk_user_badges_user
      FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_name = 'user_documents' AND column_name = 'badge_tier')
     AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_badges') THEN
    EXECUTE 'INSERT INTO "user_badges" (user_id, tier, status, tx_ref, purchased_at, expires_at, created_at, updated_at)
             SELECT user_id, COALESCE(badge_tier,''none''), COALESCE(badge_status,''none''), badge_tx_ref, badge_purchased_at, badge_expires_at, created_at, COALESCE(updated_at, NOW())
             FROM "user_documents"
             WHERE badge_tier IS NOT NULL OR badge_status IS NOT NULL OR badge_tx_ref IS NOT NULL
             ON CONFLICT (user_id) DO NOTHING';
  END IF;
END $$;

ALTER TABLE "user_documents" DROP COLUMN IF EXISTS badge_tier;
ALTER TABLE "user_documents" DROP COLUMN IF EXISTS badge_status;
ALTER TABLE "user_documents" DROP COLUMN IF EXISTS badge_tx_ref;
ALTER TABLE "user_documents" DROP COLUMN IF EXISTS badge_purchased_at;
ALTER TABLE "user_documents" DROP COLUMN IF EXISTS badge_expires_at;
DROP INDEX IF EXISTS idx_user_verifications_badge_status;