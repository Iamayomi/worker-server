-- =====================================================
-- 045_add_otp_codes_user_fk.sql
-- Enforce otp_codes.user_id -> users.id
-- Remove rows referencing deleted users, then enforce
-- =====================================================

DELETE FROM "otp_codes"
WHERE "user_id" NOT IN (SELECT id FROM "users");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_otp_codes_user') THEN
    ALTER TABLE "otp_codes" ADD CONSTRAINT fk_otp_codes_user FOREIGN KEY ("user_id") REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;
