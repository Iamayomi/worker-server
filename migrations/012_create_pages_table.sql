-- =====================================================
-- 012_create_pages_table.sql
-- CMS-managed landing pages (talent, community, about, pricing)
-- =====================================================

CREATE TABLE IF NOT EXISTS "pages" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    hero_title VARCHAR(255),
    hero_subtitle TEXT,
    hero_image VARCHAR(500),
    sections JSONB NOT NULL DEFAULT '[]',
    status VARCHAR(20) NOT NULL DEFAULT 'published',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_pages_slug_unique ON "pages" (slug);
CREATE INDEX IF NOT EXISTS idx_pages_status ON "pages" (status);
CREATE INDEX IF NOT EXISTS idx_pages_created_at ON "pages" (created_at);
