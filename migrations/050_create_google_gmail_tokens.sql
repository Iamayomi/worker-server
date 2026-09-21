-- =====================================================
-- 050_create_google_gmail_tokens.sql
-- Google Gmail OAuth token storage per user (Enterprise tier)
-- Tokens are encrypted at rest (AES-256-GCM via EncryptionUtil)
-- =====================================================

CREATE TABLE IF NOT EXISTS "google_gmail_tokens" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE,
    google_email VARCHAR(255),
    access_token_enc TEXT NOT NULL,
    refresh_token_enc TEXT,
    expires_at TIMESTAMPTZ,
    scopes JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_google_gmail_tokens_user
    ON "google_gmail_tokens" (user_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_google_gmail_tokens_user') THEN
    ALTER TABLE "google_gmail_tokens" ADD CONSTRAINT fk_google_gmail_tokens_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;