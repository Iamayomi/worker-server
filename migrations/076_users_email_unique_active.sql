-- =====================================================
-- 076_users_email_unique_active.sql
-- Email uniqueness should only apply to non-deleted users.
-- `users.email` is soft-deleted (BaseEntity.deleted_at) and `findByEmail`
-- excludes soft-deleted rows, so a plain UNIQUE(email) constraint rejects
-- re-adding an email whose previous account was deleted.
-- Replace it with a partial unique index that ignores soft-deleted rows.
-- =====================================================
ALTER TABLE public.users
    DROP CONSTRAINT IF EXISTS "UQ_97672ac88f789774dd47f7c8be3";

CREATE UNIQUE INDEX IF NOT EXISTS "UQ_users_email_active"
    ON public.users (email)
    WHERE deleted_at IS NULL;
