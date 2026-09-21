DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'email_template_category') THEN
    CREATE TYPE email_template_category AS ENUM (
      'transactional', 'marketing', 'notification', 'lifecycle', 'business', 'system'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'email_template_status') THEN
    CREATE TYPE email_template_status AS ENUM ('draft', 'active', 'archived');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "email_templates" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    key VARCHAR(100) NOT NULL,
    category email_template_category NOT NULL,
    subject VARCHAR(500) NOT NULL,
    html_content TEXT NOT NULL,
    text_content TEXT,
    variables TEXT[] DEFAULT '{}',
    status email_template_status NOT NULL DEFAULT 'draft',
    created_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_email_templates_key
    ON "email_templates" (key) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_email_templates_category
    ON "email_templates" (category);

CREATE INDEX IF NOT EXISTS idx_email_templates_status
    ON "email_templates" (status);

CREATE INDEX IF NOT EXISTS idx_email_templates_key
    ON "email_templates" (key);
