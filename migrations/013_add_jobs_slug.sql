-- =====================================================
-- 013_add_jobs_slug.sql
-- Adds human-friendly slug column to jobs for clean public URLs
-- =====================================================

ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS slug VARCHAR(255);

-- Backfill existing rows from their titles
UPDATE "jobs"
SET slug = LOWER(
    REGEXP_REPLACE(
        REGEXP_REPLACE(
            TRIM(title),
            '[^a-zA-Z0-9]+',
            '-',
            'g'
        ),
        '^-+|-+$',
        '',
        'g'
    )
)
WHERE slug IS NULL OR slug = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_slug_unique ON "jobs" (slug);
CREATE INDEX IF NOT EXISTS idx_jobs_slug ON "jobs" (slug);
