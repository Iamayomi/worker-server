-- =====================================================
-- 024_create_analytics_events_table.sql
-- View-tracking events (profile views, resume downloads, job views)
-- =====================================================

CREATE TABLE IF NOT EXISTS "analytics_events" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(30) NOT NULL,
    target_type VARCHAR(30) NOT NULL,
    target_id UUID NOT NULL,
    actor_type VARCHAR(20),
    actor_id UUID,
    ip_address VARCHAR(64),
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_target
    ON "analytics_events" (event_type, target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_target_time
    ON "analytics_events" (target_type, target_id, created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type_time
    ON "analytics_events" (event_type, created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_actor
    ON "analytics_events" (actor_id, actor_type, event_type);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_analytics_events_actor') THEN
    ALTER TABLE "analytics_events" ADD CONSTRAINT fk_analytics_events_actor FOREIGN KEY (actor_id) REFERENCES "users" (id) ON DELETE SET NULL;
  END IF;
END $$;
