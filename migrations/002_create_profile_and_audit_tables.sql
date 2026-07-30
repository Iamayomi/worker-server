-- Worker Database Migration
-- Create profile tables (talent, client, partner) and audit_logs table

-- Talent Profiles
CREATE TABLE IF NOT EXISTS talent_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  country VARCHAR(100),
  phone VARCHAR(20),
  professional_title VARCHAR(200),
  bio TEXT,
  years_of_experience SMALLINT,
  employment_type VARCHAR(50),
  work_preference VARCHAR(50),
  skills TEXT[],
  resume_url TEXT,
  portfolio_url TEXT,
  linkedin_url TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  version INTEGER DEFAULT 1,
  CONSTRAINT uq_talent_profiles_user_id UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_talent_profiles_user_id ON talent_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_talent_profiles_employment_type ON talent_profiles (employment_type);
CREATE INDEX IF NOT EXISTS idx_talent_profiles_work_preference ON talent_profiles (work_preference);
CREATE INDEX IF NOT EXISTS idx_talent_profiles_country ON talent_profiles (country);
CREATE INDEX IF NOT EXISTS idx_talent_profiles_years_of_experience ON talent_profiles (years_of_experience);

-- Client Profiles
CREATE TABLE IF NOT EXISTS client_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  company_name VARCHAR(200) NOT NULL,
  industry VARCHAR(100),
  company_size VARCHAR(20),
  website TEXT,
  country VARCHAR(100),
  company_description TEXT,
  logo_url TEXT,
  contact_first_name VARCHAR(100) NOT NULL,
  contact_last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  verification_status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  version INTEGER DEFAULT 1,
  CONSTRAINT uq_client_profiles_user_id UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_client_profiles_user_id ON client_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_client_profiles_company_name ON client_profiles (company_name);
CREATE INDEX IF NOT EXISTS idx_client_profiles_industry ON client_profiles (industry);
CREATE INDEX IF NOT EXISTS idx_client_profiles_country ON client_profiles (country);
CREATE INDEX IF NOT EXISTS idx_client_profiles_verification_status ON client_profiles (verification_status);

-- Partner Profiles
CREATE TABLE IF NOT EXISTS partner_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  organization_name VARCHAR(200) NOT NULL,
  partner_type VARCHAR(50),
  website TEXT,
  country VARCHAR(100),
  description TEXT,
  logo_url TEXT,
  contact_first_name VARCHAR(100) NOT NULL,
  contact_last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  verification_status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  version INTEGER DEFAULT 1,
  CONSTRAINT uq_partner_profiles_user_id UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_partner_profiles_user_id ON partner_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_partner_profiles_organization_name ON partner_profiles (organization_name);
CREATE INDEX IF NOT EXISTS idx_partner_profiles_partner_type ON partner_profiles (partner_type);
CREATE INDEX IF NOT EXISTS idx_partner_profiles_country ON partner_profiles (country);
CREATE INDEX IF NOT EXISTS idx_partner_profiles_verification_status ON partner_profiles (verification_status);

-- Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID NOT NULL,
  metadata JSONB,
  ip_address VARCHAR(45),
  user_agent VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs (action);
