-- =====================================================
-- 011_create_articles_table.sql
-- Content articles table (blog, job search guides, career advice)
-- =====================================================

CREATE TABLE IF NOT EXISTS "articles" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    excerpt TEXT,
    content TEXT NOT NULL,
    cover_image VARCHAR(500),
    category VARCHAR(100),
    tags TEXT[] NOT NULL DEFAULT '{}',
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    author_id UUID,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    version INTEGER NOT NULL DEFAULT 1
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_articles_slug_unique ON "articles" (slug);
CREATE INDEX IF NOT EXISTS idx_articles_status ON "articles" (status);
CREATE INDEX IF NOT EXISTS idx_articles_category ON "articles" (category);
CREATE INDEX IF NOT EXISTS idx_articles_published_at ON "articles" (published_at);
CREATE INDEX IF NOT EXISTS idx_articles_created_at ON "articles" (created_at);
