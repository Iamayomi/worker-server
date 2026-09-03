-- =====================================================
-- 041_add_referrals_fks.sql
-- Enforce referrals.partner_id -> users.id (required, cascade)
--        referrals.referred_user_id -> users.id (nullable, set null)
-- =====================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_referrals_partner') THEN
    ALTER TABLE "referrals" ADD CONSTRAINT fk_referrals_partner FOREIGN KEY (partner_id) REFERENCES "users" (id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_referrals_referred_user') THEN
    ALTER TABLE "referrals" ADD CONSTRAINT fk_referrals_referred_user FOREIGN KEY (referred_user_id) REFERENCES "users" (id) ON DELETE SET NULL;
  END IF;
END $$;
