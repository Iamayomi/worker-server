-- Worker Database Migration
-- Add total_invited column to users table

ALTER TABLE users ADD COLUMN IF NOT EXISTS total_invited INTEGER DEFAULT 0;
