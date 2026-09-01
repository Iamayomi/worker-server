-- =====================================================
-- 022_create_account_links_table.sql
-- Fingerprints (email, phone, device, IP) used to detect duplicate accounts
-- =====================================================

CREATE TABLE IF NOT EXISTS "account_links" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    link_type VARCHAR(20) NOT NULL,
    link_value VARCHAR(255) NOT NULL,
    first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    version INTEGER NOT NULL DEFAULT 1
);

-- A user may be linked to a fingerprint value once per type
CREATE UNIQUE INDEX IF NOT EXISTS idx_account_links_user_type_value_unique
    ON "account_links" (user_id, link_type, link_value);

CREATE INDEX IF NOT EXISTS idx_account_links_type_value ON "account_links" (link_type, link_value);
CREATE INDEX IF NOT EXISTS idx_account_links_user_id ON "account_links" (user_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_account_links_user') THEN
    ALTER TABLE "account_links" ADD CONSTRAINT fk_account_links_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
