-- =====================================================
-- 045_add_otp_codes_user_fk.sql
-- Enforce otp_codes.userId -> users.id
-- Remove rows referencing deleted users, then enforce
-- =====================================================

DELETE FROM "otp_codes"
WHERE "userId" NOT IN (SELECT id FROM "users");

ALTER TABLE "otp_codes"
    ADD CONSTRAINT fk_otp_codes_user FOREIGN KEY ("userId") REFERENCES "users" (id) ON DELETE CASCADE;
