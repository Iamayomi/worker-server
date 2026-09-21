-- =====================================================
-- 067_create_user_verifications.sql
-- Verified badge program.
-- Document verification is the free gate; a paid badge (blue = talent,
-- gold = client) is the public display layer, renewable annually (365 days).
-- One row per user; verification_status gates badge purchase:
--   unverified -> pending -> verified (can buy badge) -> rejected (cannot)
--   REJECTED always beats a purchased badge: rejecting a user with an
--   active badge revokes it (badge_status -> expired, badge_expires_at = now).
-- =====================================================

CREATE TABLE IF NOT EXISTS "user_verifications" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'unverified',
    verification_type VARCHAR(20),
    document_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    verification_notes TEXT,
    submitted_at TIMESTAMPTZ,
    reviewed_at TIMESTAMPTZ,
    reviewed_by UUID,
    badge_tier VARCHAR(10) NOT NULL DEFAULT 'none',
    badge_status VARCHAR(10) NOT NULL DEFAULT 'none',
    badge_tx_ref VARCHAR(255),
    badge_purchased_at TIMESTAMPTZ,
    badge_expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_user_verifications_status
    ON "user_verifications" (verification_status);
CREATE INDEX IF NOT EXISTS idx_user_verifications_badge_status
    ON "user_verifications" (badge_status) WHERE badge_status IN ('active', 'pending');

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_verifications_user') THEN
    ALTER TABLE "user_verifications"
      ADD CONSTRAINT fk_user_verifications_user
      FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;