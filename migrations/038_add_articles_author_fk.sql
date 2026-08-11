-- =====================================================
-- 038_add_articles_author_fk.sql
-- Enforce articles.author_id -> users.id (nullable)
-- Author is optional; deleting the user nulls the reference
-- =====================================================

ALTER TABLE "articles"
    ADD CONSTRAINT fk_articles_author FOREIGN KEY (author_id) REFERENCES "users" (id) ON DELETE SET NULL;
