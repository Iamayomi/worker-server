-- =====================================================
-- 038_add_articles_author_fk.sql
-- Enforce articles.author_id -> users.id (nullable)
-- Author is optional; deleting the user nulls the reference
-- =====================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_articles_author') THEN
    ALTER TABLE "articles" ADD CONSTRAINT fk_articles_author FOREIGN KEY (author_id) REFERENCES "users" (id) ON DELETE SET NULL;
  END IF;
END $$;
