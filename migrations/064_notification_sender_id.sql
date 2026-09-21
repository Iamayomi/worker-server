-- =====================================================
-- 064_notification_sender_id.sql
-- Track which administrator (if any) sent a notification via
-- the admin broadcast endpoint so the admin "Sent" list can
-- be separated from notifications the admin has received.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

ALTER TABLE IF EXISTS "notifications"
    ADD COLUMN IF NOT EXISTS sender_id UUID;

CREATE INDEX IF NOT EXISTS idx_notifications_sender_id
    ON "notifications" (sender_id);