-- =====================================================
-- 018_create_chat_tables.sql
-- Direct messaging: conversations, participants, messages
-- =====================================================

CREATE TABLE IF NOT EXISTS "conversations" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID,
    created_by UUID NOT NULL,
    last_message_at TIMESTAMPTZ,
    last_message_preview VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_conversations_last_message_at
    ON "conversations" (last_message_at DESC);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_conversations_created_by') THEN
    ALTER TABLE "conversations" ADD CONSTRAINT fk_conversations_created_by FOREIGN KEY (created_by) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_conversations_job') THEN
    ALTER TABLE "conversations" ADD CONSTRAINT fk_conversations_job FOREIGN KEY (job_id) REFERENCES "jobs" (id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "conversation_participants" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL,
    user_id UUID NOT NULL,
    last_read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- A user may appear once per conversation
CREATE UNIQUE INDEX IF NOT EXISTS idx_conversation_participants_conversation_user_unique
    ON "conversation_participants" (conversation_id, user_id);

CREATE INDEX IF NOT EXISTS idx_conversation_participants_user
    ON "conversation_participants" (user_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_conversation_participants_conversation') THEN
    ALTER TABLE "conversation_participants" ADD CONSTRAINT fk_conversation_participants_conversation FOREIGN KEY (conversation_id) REFERENCES "conversations" (id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_conversation_participants_user') THEN
    ALTER TABLE "conversation_participants" ADD CONSTRAINT fk_conversation_participants_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "messages" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL,
    sender_id UUID NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
    ON "messages" (conversation_id, created_at);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_messages_conversation') THEN
    ALTER TABLE "messages" ADD CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id) REFERENCES "conversations" (id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_messages_sender') THEN
    ALTER TABLE "messages" ADD CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
