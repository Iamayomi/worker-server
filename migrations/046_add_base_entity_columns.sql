-- Add BaseEntity columns (deleted_at) to tables that lack them,
-- and align notification/otp timestamp columns with BaseEntity naming.

ALTER TABLE account_links ADD COLUMN deleted_at timestamptz;
ALTER TABLE analytics_events ADD COLUMN deleted_at timestamptz;
ALTER TABLE audit_logs ADD COLUMN deleted_at timestamptz;
ALTER TABLE device_tokens ADD COLUMN deleted_at timestamptz;
ALTER TABLE fraud_signals ADD COLUMN deleted_at timestamptz;
ALTER TABLE hire_ratings ADD COLUMN deleted_at timestamptz;

ALTER TABLE notifications RENAME COLUMN "createdAt" TO created_at;
ALTER TABLE notifications RENAME COLUMN "updatedAt" TO updated_at;
ALTER TABLE notifications ADD COLUMN deleted_at timestamptz;

ALTER TABLE otp_codes RENAME COLUMN "createdAt" TO created_at;
ALTER TABLE otp_codes RENAME COLUMN "updatedAt" TO updated_at;
ALTER TABLE otp_codes ADD COLUMN deleted_at timestamptz;
