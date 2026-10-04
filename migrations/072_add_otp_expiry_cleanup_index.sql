-- Supports the scheduled deletion of OTPs that have passed their retention window.
CREATE INDEX IF NOT EXISTS idx_otp_codes_expires_at_id
    ON "otp_codes" (expires_at, id);
