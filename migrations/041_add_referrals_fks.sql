-- =====================================================
-- 041_add_referrals_fks.sql
-- Enforce referrals.partner_id -> users.id (required, cascade)
--        referrals.referred_user_id -> users.id (nullable, set null)
-- =====================================================

ALTER TABLE "referrals"
    ADD CONSTRAINT fk_referrals_partner FOREIGN KEY (partner_id) REFERENCES "users" (id) ON DELETE CASCADE;

ALTER TABLE "referrals"
    ADD CONSTRAINT fk_referrals_referred_user FOREIGN KEY (referred_user_id) REFERENCES "users" (id) ON DELETE SET NULL;
