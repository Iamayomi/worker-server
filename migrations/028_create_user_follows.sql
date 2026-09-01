-- =====================================================
-- 028_create_user_follows.sql
-- Generic follows table: any user can follow any user.
-- follower_id follows followed_id.
-- =====================================================

CREATE TABLE IF NOT EXISTS "user_follows" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "follower_id" UUID NOT NULL,
    "followed_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "deleted_at" TIMESTAMPTZ,
    "version" INTEGER NOT NULL DEFAULT 1
);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_user_follows_unique_pair"
    ON "user_follows" ("follower_id", "followed_id")
    WHERE "deleted_at" IS NULL;

CREATE INDEX IF NOT EXISTS "idx_user_follows_follower"
    ON "user_follows" ("follower_id", "followed_id")
    WHERE "deleted_at" IS NULL;

CREATE INDEX IF NOT EXISTS "idx_user_follows_followed"
    ON "user_follows" ("followed_id", "follower_id")
    WHERE "deleted_at" IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_follows_follower') THEN
    ALTER TABLE "user_follows" ADD CONSTRAINT "fk_user_follows_follower" FOREIGN KEY ("follower_id") REFERENCES "users" ("id") ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_follows_followed') THEN
    ALTER TABLE "user_follows" ADD CONSTRAINT "fk_user_follows_followed" FOREIGN KEY ("followed_id") REFERENCES "users" ("id") ON DELETE CASCADE;
  END IF;
END $$;
