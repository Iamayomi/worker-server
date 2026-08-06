-- =====================================================
-- 030_add_chat_attachments.sql
-- Add optional attachment metadata to chat messages
-- =====================================================

ALTER TABLE "messages"
    ADD COLUMN IF NOT EXISTS attachment_url VARCHAR(2048),
    ADD COLUMN IF NOT EXISTS attachment_name VARCHAR(512),
    ADD COLUMN IF NOT EXISTS attachment_size BIGINT,
    ADD COLUMN IF NOT EXISTS attachment_type VARCHAR(128);

CREATE INDEX IF NOT EXISTS idx_messages_attachment_url
    ON "messages" (attachment_url)
    WHERE attachment_url IS NOT NULL;
