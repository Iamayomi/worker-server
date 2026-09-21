-- =====================================================
-- 069_add_user_document_types.sql
-- Track the kind of document behind each verification submission URL.
-- document_types mirrors document_urls (same length, aligned by index) so the
-- free gate keeps working with a single reviewer-facing list of {url, type}.
-- =====================================================

ALTER TABLE "user_documents"
    ADD COLUMN IF NOT EXISTS document_types JSONB NOT NULL DEFAULT '[]'::jsonb;