-- =====================================================
-- 035_create_google_calendar_tokens.sql
-- Google Calendar OAuth token storage per user
-- Tokens are encrypted at rest (AES-256-GCM via EncryptionUtil)
-- =====================================================

CREATE TABLE IF NOT EXISTS "google_calendar_tokens" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE,
    google_gmail VARCHAR(255),
    access_token_enc TEXT NOT NULL,
    refresh_token_enc TEXT,
    expires_at TIMESTAMPTZ,
    scopes JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_google_calendar_tokens_user
    ON "google_calendar_tokens" (user_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_google_calendar_tokens_user') THEN
    ALTER TABLE "google_calendar_tokens" ADD CONSTRAINT fk_google_calendar_tokens_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
