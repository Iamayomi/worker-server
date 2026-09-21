-- =====================================================
-- 063_conversation_requests.sql
-- Chat requests: conversations now start as a pending request that the
-- recipient accepts or declines before messages can be exchanged. Existing
-- conversations default to 'accepted' so no history changes behaviour.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

ALTER TABLE IF EXISTS "conversations"
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'accepted';

CREATE INDEX IF NOT EXISTS idx_conversations_status
    ON "conversations" (status);
