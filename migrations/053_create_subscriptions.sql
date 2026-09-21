-- =====================================================
-- 053_create_subscriptions.sql
-- LEGACY subscriptions shape (subscriber_id / plan_token / next_due_date),
-- superseded by 048_create_subscriptions.sql. 048 runs first and creates the
-- canonical table, so this migration is a no-op whenever a subscriptions
-- table already exists. It only applies when the table is entirely absent.
-- Idempotent: runs safely on already-migrated databases.
-- =====================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'subscriptions'
  ) THEN
    CREATE TABLE "subscriptions" (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        plan VARCHAR(50) NOT NULL DEFAULT 'free',
        status VARCHAR(50) NOT NULL DEFAULT 'trialing',
        subscriber_id BIGINT,
        plan_token VARCHAR(255),
        amount INTEGER,
        currency VARCHAR(10) NOT NULL DEFAULT 'NGN',
        next_due_date TIMESTAMPTZ,
        trial_ends_at TIMESTAMPTZ,
        cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
        cancelled_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ
    );

    CREATE UNIQUE INDEX IF NOT EXISTS uq_subscriptions_user_id ON "subscriptions" (user_id);
    CREATE UNIQUE INDEX IF NOT EXISTS uq_subscriptions_subscriber_id ON "subscriptions" (subscriber_id) WHERE subscriber_id IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON "subscriptions" (status);

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_subscriptions_user') THEN
      ALTER TABLE "subscriptions" ADD CONSTRAINT fk_subscriptions_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
    END IF;
  END IF;
END $$;
