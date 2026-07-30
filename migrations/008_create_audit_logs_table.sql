-- Add device_info column to audit_logs if it doesn't exist (002 already creates the table)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'audit_logs' AND column_name = 'device_info'
  ) THEN
    ALTER TABLE audit_logs ADD COLUMN device_info VARCHAR(255);
  END IF;
END $$;
