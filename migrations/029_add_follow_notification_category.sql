-- Add 'follow' to notifications_category_enum
ALTER TYPE "notifications_category_enum" ADD VALUE IF NOT EXISTS 'follow';
