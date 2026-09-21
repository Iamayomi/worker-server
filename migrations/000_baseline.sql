-- =====================================================
-- 000_baseline.sql
-- Baseline schema for FRESH databases.
--
-- The numbered migrations (008+) are incremental patches written against a
-- schema that was originally created by TypeORM sync; they assume core tables
-- (users, talent_profiles, client_profiles, notifications, otp_codes, ...)
-- already exist and therefore cannot bootstrap an empty database on their own.
--
-- This baseline captures the complete current schema so `pnpm migrate` can
-- build a fresh database end-to-end. It is a no-op whenever the schema is
-- already present, so it is safe to replay (the migration runner re-runs every
-- file on each invocation).
--
-- NOTE: uses psql metacommands (\gset / \if), so it must be run through
-- scripts/migrate-database.sh (psql), not through TypeORM's migration loader.
-- =====================================================

-- Bootstrap only when the core schema is absent; otherwise skip entirely.
SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'users'
) AS worker_schema_present \gset

\if :worker_schema_present
\echo '000_baseline.sql: schema already present - skipping baseline'
\else
\echo '000_baseline.sql: empty database detected - creating baseline schema'

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.10 (Ubuntu 17.10-0ubuntu0.25.10.1)
-- Dumped by pg_dump version 17.10 (Ubuntu 17.10-0ubuntu0.25.10.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: device_tokens_platform_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.device_tokens_platform_enum AS ENUM (
    'ios',
    'android',
    'web'
);


--
-- Name: email_templates_category_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.email_templates_category_enum AS ENUM (
    'transactional',
    'marketing',
    'notification',
    'lifecycle',
    'business',
    'system'
);


--
-- Name: email_templates_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.email_templates_status_enum AS ENUM (
    'draft',
    'active',
    'archived'
);


--
-- Name: notifications_category_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.notifications_category_enum AS ENUM (
    'auth',
    'system',
    'job',
    'application',
    'offer',
    'chat',
    'follow',
    'interview',
    'billing',
    'outreach',
    'talent'
);


--
-- Name: notifications_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.notifications_status_enum AS ENUM (
    'pending',
    'sent',
    'delivered',
    'failed',
    'read'
);


--
-- Name: notifications_type_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.notifications_type_enum AS ENUM (
    'email',
    'in_app',
    'push'
);


--
-- Name: otp_codes_status_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.otp_codes_status_enum AS ENUM (
    'pending',
    'verified',
    'expired',
    'failed'
);


--
-- Name: otp_codes_type_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.otp_codes_type_enum AS ENUM (
    'email_verification',
    'password_reset',
    'login',
    'invitation'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: account_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account_links (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    link_type character varying(20) NOT NULL,
    link_value character varying(255) NOT NULL,
    first_seen_at timestamp with time zone NOT NULL,
    last_seen_at timestamp with time zone NOT NULL
);


--
-- Name: analytics_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_events (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    event_type character varying(30) NOT NULL,
    target_type character varying(30) NOT NULL,
    target_id uuid NOT NULL,
    actor_type character varying(20),
    actor_id uuid,
    ip_address character varying(64),
    user_agent text
);


--
-- Name: application_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.application_events (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    application_id uuid NOT NULL,
    from_status character varying(30),
    to_status character varying(30) NOT NULL,
    actor_id uuid,
    actor_role character varying(30),
    note text
);


--
-- Name: applications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.applications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    job_id uuid NOT NULL,
    talent_profile_id uuid NOT NULL,
    status character varying(30) DEFAULT 'applied'::character varying NOT NULL,
    applicant_name character varying(200) NOT NULL,
    applicant_email character varying(255) NOT NULL,
    applicant_phone character varying(20),
    years_of_experience smallint,
    cover_letter text,
    proposed_rate numeric,
    currency character varying(3),
    client_note text,
    rejection_reason text
);


--
-- Name: articles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.articles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    title character varying(255) NOT NULL,
    slug character varying(255) NOT NULL,
    excerpt text,
    content text NOT NULL,
    cover_image character varying(500),
    category character varying(100),
    tags text NOT NULL,
    status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    author_id uuid,
    published_at timestamp with time zone
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    actor_id uuid,
    actor_email character varying(255),
    action character varying(50) NOT NULL,
    target_type character varying(30) NOT NULL,
    target_id uuid,
    severity character varying(20) DEFAULT 'info'::character varying NOT NULL,
    ip_address character varying(64),
    user_agent text,
    metadata jsonb
);


--
-- Name: certifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.certifications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    talent_profile_id uuid NOT NULL,
    name character varying NOT NULL,
    issuer character varying NOT NULL,
    issue_date date NOT NULL,
    expiry_date date,
    credential_url character varying,
    credential_id character varying,
    description text
);


--
-- Name: client_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.client_profiles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    company_name character varying(200) NOT NULL,
    industry character varying(100),
    company_size character varying(20),
    website text,
    country character varying(100),
    company_description text,
    logo_url text,
    contact_first_name character varying(100) NOT NULL,
    contact_last_name character varying(100) NOT NULL,
    phone character varying(20),
    verification_status character varying(20) DEFAULT 'pending'::character varying NOT NULL
);


--
-- Name: content_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_reports (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    reporter_id uuid NOT NULL,
    target_type character varying(30) NOT NULL,
    target_id uuid NOT NULL,
    reason character varying(50) NOT NULL,
    description text,
    status character varying(30) DEFAULT 'pending'::character varying NOT NULL,
    action_taken character varying(30) DEFAULT 'none'::character varying NOT NULL,
    admin_id uuid,
    admin_note text,
    resolved_at timestamp with time zone
);


--
-- Name: conversation_participants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.conversation_participants (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    conversation_id uuid NOT NULL,
    user_id uuid NOT NULL,
    last_read_at timestamp with time zone
);


--
-- Name: conversations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.conversations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    job_id uuid,
    created_by uuid NOT NULL,
    last_message_at timestamp with time zone,
    last_message_preview character varying(500)
);


--
-- Name: device_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.device_tokens (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    token character varying(512) NOT NULL,
    platform public.device_tokens_platform_enum NOT NULL,
    is_active boolean DEFAULT true NOT NULL
);


--
-- Name: educations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.educations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    talent_profile_id uuid NOT NULL,
    institution character varying NOT NULL,
    degree character varying NOT NULL,
    field_of_study character varying,
    start_date date NOT NULL,
    end_date date,
    is_current boolean DEFAULT false NOT NULL,
    grade character varying,
    description text
);


--
-- Name: email_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.email_templates (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    name character varying(255) NOT NULL,
    key character varying(100) NOT NULL,
    category public.email_templates_category_enum NOT NULL,
    subject character varying(500) NOT NULL,
    html_content text NOT NULL,
    text_content text,
    variables text NOT NULL,
    status public.email_templates_status_enum DEFAULT 'draft'::public.email_templates_status_enum NOT NULL,
    created_by uuid
);


--
-- Name: fraud_signals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fraud_signals (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    signal_type character varying(50) NOT NULL,
    severity character varying(20) DEFAULT 'low'::character varying NOT NULL,
    status character varying(20) DEFAULT 'open'::character varying NOT NULL,
    description text,
    metadata jsonb,
    ip_address character varying(64),
    device_info text,
    reviewed_by uuid,
    reviewed_at timestamp with time zone
);


--
-- Name: google_calendar_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.google_calendar_tokens (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    google_gmail character varying(255),
    access_token_enc text NOT NULL,
    refresh_token_enc text,
    expires_at timestamp with time zone,
    scopes jsonb
);


--
-- Name: google_gmail_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.google_gmail_tokens (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    google_email character varying(255),
    access_token_enc text NOT NULL,
    refresh_token_enc text,
    expires_at timestamp with time zone,
    scopes jsonb
);


--
-- Name: hire_ratings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hire_ratings (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    application_id uuid NOT NULL,
    job_id uuid NOT NULL,
    talent_profile_id uuid NOT NULL,
    client_profile_id uuid NOT NULL,
    rating smallint NOT NULL,
    review text
);


--
-- Name: interview_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.interview_events (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    interview_id uuid NOT NULL,
    event_type character varying(30) NOT NULL,
    from_status character varying(20),
    to_status character varying(20),
    actor_id uuid,
    actor_role character varying(30),
    note text
);


--
-- Name: interview_participants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.interview_participants (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    interview_id uuid NOT NULL,
    party character varying(20) NOT NULL,
    profile_id uuid NOT NULL,
    rsvp_status character varying(20) DEFAULT 'invited'::character varying NOT NULL,
    note text,
    responded_at timestamp with time zone
);


--
-- Name: interviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.interviews (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    application_id uuid NOT NULL,
    job_id uuid NOT NULL,
    company_id uuid NOT NULL,
    candidate_id uuid NOT NULL,
    type character varying(30) NOT NULL,
    status character varying(20) DEFAULT 'invited'::character varying NOT NULL,
    scheduled_at timestamp with time zone NOT NULL,
    timezone character varying(64) DEFAULT 'UTC'::character varying NOT NULL,
    duration_minutes smallint DEFAULT '60'::smallint NOT NULL,
    meeting_link character varying(500),
    video_provider character varying(20),
    google_event_id character varying(255),
    location character varying(500),
    rating smallint,
    technical_skills_rating smallint,
    communication_rating smallint,
    experience_rating smallint,
    culture_fit_rating smallint,
    recommendation character varying(20),
    feedback text,
    reschedule_count smallint DEFAULT '0'::smallint NOT NULL,
    proposed_reschedule_at timestamp with time zone,
    reschedule_requested_at timestamp with time zone,
    reminder_job_ids jsonb DEFAULT '[]'::jsonb NOT NULL
);


--
-- Name: invoices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoices (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    subscription_id uuid,
    tx_ref character varying(255),
    flw_transaction_id character varying(255),
    plan character varying(20) NOT NULL,
    amount numeric,
    currency character varying(5) DEFAULT 'NGN'::character varying NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    paid_at timestamp with time zone
);


--
-- Name: job_alerts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job_alerts (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    role character varying(255),
    location character varying(255),
    country character varying(100),
    salary_min integer,
    currency character varying(10),
    skills jsonb DEFAULT '[]'::jsonb NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: job_risk_assessments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job_risk_assessments (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    job_id uuid NOT NULL,
    client_profile_id uuid NOT NULL,
    risk_score integer DEFAULT 0 NOT NULL,
    risk_level character varying(20) DEFAULT 'none'::character varying NOT NULL,
    status character varying(30) DEFAULT 'pass'::character varying NOT NULL,
    signals jsonb DEFAULT '[]'::jsonb NOT NULL,
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    admin_note text
);


--
-- Name: jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jobs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    client_profile_id uuid NOT NULL,
    title character varying(255) NOT NULL,
    description text NOT NULL,
    category character varying(100),
    employment_type character varying(50) NOT NULL,
    work_preference character varying(50) NOT NULL,
    location character varying(255) NOT NULL,
    country character varying(100),
    salary_min numeric(12,2),
    salary_max numeric(12,2),
    currency character varying(3),
    cost numeric(12,2),
    skills_required text NOT NULL,
    experience_required character varying(255),
    status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    application_type character varying(30) DEFAULT 'easy_apply'::character varying NOT NULL,
    application_email character varying(255),
    application_external_url character varying(500),
    expires_at timestamp with time zone NOT NULL,
    is_boosted boolean DEFAULT false NOT NULL,
    boosted_until timestamp with time zone
);


--
-- Name: messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.messages (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    conversation_id uuid NOT NULL,
    sender_id uuid NOT NULL,
    body text NOT NULL,
    attachment_url character varying(2048),
    attachment_name character varying(512),
    attachment_size bigint,
    attachment_type character varying(128)
);


--
-- Name: notification_preferences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_preferences (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    preferences jsonb NOT NULL
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    type public.notifications_type_enum NOT NULL,
    category public.notifications_category_enum NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    status public.notifications_status_enum DEFAULT 'pending'::public.notifications_status_enum NOT NULL,
    email_id character varying(255),
    template_name character varying(255),
    metadata jsonb,
    sent_at timestamp with time zone,
    read_at timestamp with time zone
);


--
-- Name: otp_codes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.otp_codes (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    reference character varying(64) NOT NULL,
    code character varying(100) NOT NULL,
    user_id uuid NOT NULL,
    email character varying(255) NOT NULL,
    type public.otp_codes_type_enum DEFAULT 'email_verification'::public.otp_codes_type_enum NOT NULL,
    status public.otp_codes_status_enum DEFAULT 'pending'::public.otp_codes_status_enum NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    max_attempts integer DEFAULT 3 NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    verified_at timestamp with time zone
);


--
-- Name: pages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pages (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    slug character varying(100) NOT NULL,
    title character varying(255) NOT NULL,
    hero_title character varying(255),
    hero_subtitle text,
    hero_image character varying(500),
    sections jsonb DEFAULT '[]'::jsonb NOT NULL,
    status character varying(20) DEFAULT 'published'::character varying NOT NULL
);


--
-- Name: referrals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.referrals (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    partner_id uuid NOT NULL,
    referred_user_id uuid,
    referred_email character varying(255) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    commission numeric(12,2) DEFAULT '0'::numeric NOT NULL,
    notes text
);


--
-- Name: saved_jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.saved_jobs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    talent_profile_id uuid NOT NULL,
    job_id uuid NOT NULL
);


--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscriptions (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    plan character varying(20) DEFAULT 'free'::character varying NOT NULL,
    status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    "interval" character varying(10) DEFAULT 'monthly'::character varying NOT NULL,
    amount numeric,
    currency character varying(5) DEFAULT 'NGN'::character varying NOT NULL,
    flw_subscription_id character varying,
    flw_plan_id character varying,
    tx_ref character varying(255),
    current_period_start timestamp with time zone,
    current_period_end timestamp with time zone,
    cancel_at_period_end boolean DEFAULT false NOT NULL,
    trial_ends_at timestamp with time zone,
    cancelled_at timestamp with time zone
);


--
-- Name: talent_outreach; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.talent_outreach (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    client_user_id uuid NOT NULL,
    talent_user_id uuid NOT NULL,
    talent_profile_id uuid NOT NULL,
    role_title character varying(255) NOT NULL,
    message text NOT NULL,
    salary_min numeric,
    salary_max numeric,
    salary_currency character varying(5) DEFAULT 'NGN'::character varying NOT NULL,
    work_preference character varying(50),
    status character varying(20) DEFAULT 'sent'::character varying NOT NULL
);


--
-- Name: talent_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.talent_profiles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    country character varying(100),
    state_of_residence character varying(100),
    gender character varying(50),
    phone character varying(20),
    professional_title character varying(200),
    bio text,
    years_of_experience smallint,
    employment_type character varying(50),
    work_preference character varying(50),
    skills text[],
    resume_url text,
    portfolio_url text,
    linkedin_url text,
    avatar_url text,
    salary_min numeric,
    salary_max numeric,
    salary_currency character varying(5) DEFAULT 'NGN'::character varying NOT NULL,
    availability_date date,
    open_to_work boolean DEFAULT true NOT NULL,
    last_active_at timestamp with time zone,
    visibility character varying(20) DEFAULT 'public'::character varying NOT NULL
);


--
-- Name: talent_saved_searches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.talent_saved_searches (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    user_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    criteria jsonb DEFAULT '{}'::jsonb NOT NULL,
    last_run_at timestamp with time zone
);


--
-- Name: user_blocks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_blocks (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    blocker_id uuid NOT NULL,
    blocked_id uuid NOT NULL,
    reason character varying(255)
);


--
-- Name: user_follows; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_follows (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    follower_id uuid NOT NULL,
    followed_id uuid NOT NULL
);


--
-- Name: user_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_reports (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    reporter_id uuid NOT NULL,
    reported_id uuid NOT NULL,
    reason character varying(50) NOT NULL,
    description text,
    status character varying(30) DEFAULT 'pending'::character varying NOT NULL,
    action_taken character varying(30) DEFAULT 'none'::character varying NOT NULL,
    admin_id uuid,
    admin_note text,
    resolved_at timestamp with time zone
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    email character varying(255) NOT NULL,
    password_hash character varying(255),
    account_type character varying(20) DEFAULT 'client'::character varying NOT NULL,
    roles text DEFAULT 'user'::text NOT NULL,
    email_verified boolean DEFAULT false NOT NULL,
    phone_verified boolean DEFAULT false NOT NULL,
    status character varying(20) DEFAULT 'pending_verification'::character varying NOT NULL,
    temp_password boolean DEFAULT false NOT NULL,
    terms_accepted boolean DEFAULT false NOT NULL,
    invited_by uuid,
    invited_at timestamp without time zone,
    last_login_at timestamp with time zone,
    referral_code character varying(12),
    analytics_email_opt_in boolean DEFAULT false NOT NULL,
    avatar_url character varying(2048)
);


--
-- Name: webhook_receipts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.webhook_receipts (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    transaction_id bigint,
    tx_ref character varying,
    event_type character varying NOT NULL,
    payload jsonb DEFAULT '{}'::jsonb NOT NULL,
    status character varying DEFAULT 'processed'::character varying NOT NULL
);


--
-- Name: work_experiences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.work_experiences (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    deleted_at timestamp without time zone,
    talent_profile_id uuid NOT NULL,
    company_name character varying NOT NULL,
    role character varying NOT NULL,
    description text,
    start_date date NOT NULL,
    end_date date,
    is_current boolean DEFAULT false NOT NULL
);


--
-- Name: email_templates PK_06c564c515d8cdb40b6f3bfbbb4; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_templates
    ADD CONSTRAINT "PK_06c564c515d8cdb40b6f3bfbbb4" PRIMARY KEY (id);


--
-- Name: educations PK_09d2f29e7f6f31f5c01d79d2dbf; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educations
    ADD CONSTRAINT "PK_09d2f29e7f6f31f5c01d79d2dbf" PRIMARY KEY (id);


--
-- Name: articles PK_0a6e2c450d83e0b6052c2793334; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.articles
    ADD CONSTRAINT "PK_0a6e2c450d83e0b6052c2793334" PRIMARY KEY (id);


--
-- Name: user_blocks PK_0bae5f5cab7574a84889462187c; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_blocks
    ADD CONSTRAINT "PK_0bae5f5cab7574a84889462187c" PRIMARY KEY (id);


--
-- Name: messages PK_18325f38ae6de43878487eff986; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT "PK_18325f38ae6de43878487eff986" PRIMARY KEY (id);


--
-- Name: webhook_receipts PK_1a8bab60675c961a6c4a654086c; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_receipts
    ADD CONSTRAINT "PK_1a8bab60675c961a6c4a654086c" PRIMARY KEY (id);


--
-- Name: audit_logs PK_1bb179d048bbc581caa3b013439; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY (id);


--
-- Name: saved_jobs PK_1e106c66fc89f96addc57f71fb0; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_jobs
    ADD CONSTRAINT "PK_1e106c66fc89f96addc57f71fb0" PRIMARY KEY (id);


--
-- Name: work_experiences PK_3189db15aaccc2861851ea3da17; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.work_experiences
    ADD CONSTRAINT "PK_3189db15aaccc2861851ea3da17" PRIMARY KEY (id);


--
-- Name: hire_ratings PK_3569e3d1295b5f7c9c1dd209983; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hire_ratings
    ADD CONSTRAINT "PK_3569e3d1295b5f7c9c1dd209983" PRIMARY KEY (id);


--
-- Name: analytics_events PK_5d643d67a09b55653e98616f421; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_events
    ADD CONSTRAINT "PK_5d643d67a09b55653e98616f421" PRIMARY KEY (id);


--
-- Name: conversation_participants PK_61b51428ad9453f5921369fbe94; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_participants
    ADD CONSTRAINT "PK_61b51428ad9453f5921369fbe94" PRIMARY KEY (id);


--
-- Name: invoices PK_668cef7c22a427fd822cc1be3ce; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT "PK_668cef7c22a427fd822cc1be3ce" PRIMARY KEY (id);


--
-- Name: talent_outreach PK_67920f72de26ec80e2f6f7d6ca6; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.talent_outreach
    ADD CONSTRAINT "PK_67920f72de26ec80e2f6f7d6ca6" PRIMARY KEY (id);


--
-- Name: notifications PK_6a72c3c0f683f6462415e653c3a; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY (id);


--
-- Name: content_reports PK_6c59a68146cdde8de564ee649c1; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_reports
    ADD CONSTRAINT "PK_6c59a68146cdde8de564ee649c1" PRIMARY KEY (id);


--
-- Name: fraud_signals PK_6d07a75e9b30fbf85c6ed3129d0; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fraud_signals
    ADD CONSTRAINT "PK_6d07a75e9b30fbf85c6ed3129d0" PRIMARY KEY (id);


--
-- Name: device_tokens PK_84700be257607cfb1f9dc2e52c3; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_tokens
    ADD CONSTRAINT "PK_84700be257607cfb1f9dc2e52c3" PRIMARY KEY (id);


--
-- Name: job_alerts PK_86de3f72f9720d708e6a2729a09; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_alerts
    ADD CONSTRAINT "PK_86de3f72f9720d708e6a2729a09" PRIMARY KEY (id);


--
-- Name: google_calendar_tokens PK_8910df80a5554d849e07f5abe71; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_calendar_tokens
    ADD CONSTRAINT "PK_8910df80a5554d849e07f5abe71" PRIMARY KEY (id);


--
-- Name: pages PK_8f21ed625aa34c8391d636b7d3b; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pages
    ADD CONSTRAINT "PK_8f21ed625aa34c8391d636b7d3b" PRIMARY KEY (id);


--
-- Name: interview_events PK_930641cff722c84acc42e443589; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interview_events
    ADD CONSTRAINT "PK_930641cff722c84acc42e443589" PRIMARY KEY (id);


--
-- Name: applications PK_938c0a27255637bde919591888f; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT "PK_938c0a27255637bde919591888f" PRIMARY KEY (id);


--
-- Name: otp_codes PK_9d0487965ac1837d57fec4d6a26; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.otp_codes
    ADD CONSTRAINT "PK_9d0487965ac1837d57fec4d6a26" PRIMARY KEY (id);


--
-- Name: users PK_a3ffb1c0c8416b9fc6f907b7433; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY (id);


--
-- Name: subscriptions PK_a87248d73155605cf782be9ee5e; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT "PK_a87248d73155605cf782be9ee5e" PRIMARY KEY (id);


--
-- Name: job_risk_assessments PK_aa8d51aeef7f225720f4b7c11e3; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_risk_assessments
    ADD CONSTRAINT "PK_aa8d51aeef7f225720f4b7c11e3" PRIMARY KEY (id);


--
-- Name: talent_saved_searches PK_bb14cad1ba7c4834e9170ca2f02; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.talent_saved_searches
    ADD CONSTRAINT "PK_bb14cad1ba7c4834e9170ca2f02" PRIMARY KEY (id);


--
-- Name: google_gmail_tokens PK_c4b778accc2911496ef592a03d6; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_gmail_tokens
    ADD CONSTRAINT "PK_c4b778accc2911496ef592a03d6" PRIMARY KEY (id);


--
-- Name: jobs PK_cf0a6c42b72fcc7f7c237def345; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT "PK_cf0a6c42b72fcc7f7c237def345" PRIMARY KEY (id);


--
-- Name: user_reports PK_d727f04c93f97a3d445a647d234; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_reports
    ADD CONSTRAINT "PK_d727f04c93f97a3d445a647d234" PRIMARY KEY (id);


--
-- Name: user_follows PK_da8e8793113adf3015952880966; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_follows
    ADD CONSTRAINT "PK_da8e8793113adf3015952880966" PRIMARY KEY (id);


--
-- Name: account_links PK_e03b1e79173941b176b58836ecd; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_links
    ADD CONSTRAINT "PK_e03b1e79173941b176b58836ecd" PRIMARY KEY (id);


--
-- Name: talent_profiles PK_e4eee4327b8ed3e4c7cab5d4cc2; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.talent_profiles
    ADD CONSTRAINT "PK_e4eee4327b8ed3e4c7cab5d4cc2" PRIMARY KEY (id);


--
-- Name: notification_preferences PK_e94e2b543f2f218ee68e4f4fad2; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT "PK_e94e2b543f2f218ee68e4f4fad2" PRIMARY KEY (id);


--
-- Name: referrals PK_ea9980e34f738b6252817326c08; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT "PK_ea9980e34f738b6252817326c08" PRIMARY KEY (id);


--
-- Name: conversations PK_ee34f4f7ced4ec8681f26bf04ef; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT "PK_ee34f4f7ced4ec8681f26bf04ef" PRIMARY KEY (id);


--
-- Name: interview_participants PK_f94885bfed0b31021fdb758dfc4; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interview_participants
    ADD CONSTRAINT "PK_f94885bfed0b31021fdb758dfc4" PRIMARY KEY (id);


--
-- Name: client_profiles PK_fc4acd4b04f4a0537e7213f8ddd; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_profiles
    ADD CONSTRAINT "PK_fc4acd4b04f4a0537e7213f8ddd" PRIMARY KEY (id);


--
-- Name: application_events PK_fd185969787381d8bf8c529bc00; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_events
    ADD CONSTRAINT "PK_fd185969787381d8bf8c529bc00" PRIMARY KEY (id);


--
-- Name: interviews PK_fd41af1f96d698fa33c2f070f47; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interviews
    ADD CONSTRAINT "PK_fd41af1f96d698fa33c2f070f47" PRIMARY KEY (id);


--
-- Name: certifications PK_fd763d412e4a1fb1b6dadd6e72b; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.certifications
    ADD CONSTRAINT "PK_fd763d412e4a1fb1b6dadd6e72b" PRIMARY KEY (id);


--
-- Name: job_risk_assessments REL_532b472dba00a2c66c6a769cc1; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_risk_assessments
    ADD CONSTRAINT "REL_532b472dba00a2c66c6a769cc1" UNIQUE (job_id);


--
-- Name: applications UQ_088e6839a1c4c06c5627dfa0993; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT "UQ_088e6839a1c4c06c5627dfa0993" UNIQUE (job_id, talent_profile_id);


--
-- Name: articles UQ_1123ff6815c5b8fec0ba9fec370; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.articles
    ADD CONSTRAINT "UQ_1123ff6815c5b8fec0ba9fec370" UNIQUE (slug);


--
-- Name: interview_participants UQ_175b4c41827137d4a3347ef78bb; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interview_participants
    ADD CONSTRAINT "UQ_175b4c41827137d4a3347ef78bb" UNIQUE (interview_id, party, profile_id);


--
-- Name: hire_ratings UQ_196a224e280ed5b97f3df1daaa2; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hire_ratings
    ADD CONSTRAINT "UQ_196a224e280ed5b97f3df1daaa2" UNIQUE (application_id);


--
-- Name: otp_codes UQ_32c22f3625152c9351e1df834c6; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.otp_codes
    ADD CONSTRAINT "UQ_32c22f3625152c9351e1df834c6" UNIQUE (reference);


--
-- Name: saved_jobs UQ_4e5a605f1583a4cf11bb99e65ba; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_jobs
    ADD CONSTRAINT "UQ_4e5a605f1583a4cf11bb99e65ba" UNIQUE (talent_profile_id, job_id);


--
-- Name: client_profiles UQ_542bfcd136b7ef76af7e4edf1d7; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_profiles
    ADD CONSTRAINT "UQ_542bfcd136b7ef76af7e4edf1d7" UNIQUE (user_id);


--
-- Name: google_gmail_tokens UQ_60acc657c3d37c7705edeff8619; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_gmail_tokens
    ADD CONSTRAINT "UQ_60acc657c3d37c7705edeff8619" UNIQUE (user_id);


--
-- Name: jobs UQ_628474e35048b7f7836497c8d68; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT "UQ_628474e35048b7f7836497c8d68" UNIQUE (client_profile_id, title);


--
-- Name: google_calendar_tokens UQ_63bdab91c5faf64e4d8227e7ae2; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_calendar_tokens
    ADD CONSTRAINT "UQ_63bdab91c5faf64e4d8227e7ae2" UNIQUE (user_id);


--
-- Name: notification_preferences UQ_64c90edc7310c6be7c10c96f675; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT "UQ_64c90edc7310c6be7c10c96f675" UNIQUE (user_id);


--
-- Name: users UQ_97672ac88f789774dd47f7c8be3; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE (email);


--
-- Name: email_templates UQ_b85e02f9cb9961804a773723bb7; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.email_templates
    ADD CONSTRAINT "UQ_b85e02f9cb9961804a773723bb7" UNIQUE (key);


--
-- Name: users UQ_ba10055f9ef9690e77cf6445cba; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "UQ_ba10055f9ef9690e77cf6445cba" UNIQUE (referral_code);


--
-- Name: talent_profiles UQ_c5735de7605665c0d137fe045fa; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.talent_profiles
    ADD CONSTRAINT "UQ_c5735de7605665c0d137fe045fa" UNIQUE (user_id);


--
-- Name: conversation_participants UQ_fdcd6405d74e797f10fa8360338; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_participants
    ADD CONSTRAINT "UQ_fdcd6405d74e797f10fa8360338" UNIQUE (conversation_id, user_id);


--
-- Name: pages UQ_fe66ca6a86dc94233e5d7789535; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pages
    ADD CONSTRAINT "UQ_fe66ca6a86dc94233e5d7789535" UNIQUE (slug);


--
-- Name: account_links uq_account_links_user_type_value; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_links
    ADD CONSTRAINT uq_account_links_user_type_value UNIQUE (user_id, link_type, link_value);


--
-- Name: content_reports uq_content_reports_active_report; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_reports
    ADD CONSTRAINT uq_content_reports_active_report UNIQUE (reporter_id, target_type, target_id);


--
-- Name: user_blocks uq_user_blocks_pair; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_blocks
    ADD CONSTRAINT uq_user_blocks_pair UNIQUE (blocker_id, blocked_id);


--
-- Name: user_reports uq_user_reports_active_report; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_reports
    ADD CONSTRAINT uq_user_reports_active_report UNIQUE (reporter_id, reported_id);


--
-- Name: IDX_0152d2abe272fe6f19781e8aa3; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0152d2abe272fe6f19781e8aa3" ON public.fraud_signals USING btree (user_id);


--
-- Name: IDX_01b50ed733693a4b307e528292; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_01b50ed733693a4b307e528292" ON public.referrals USING btree (partner_id);


--
-- Name: IDX_051a676e8167df14c0f46bccbd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_051a676e8167df14c0f46bccbd" ON public.jobs USING btree (work_preference);


--
-- Name: IDX_088e6839a1c4c06c5627dfa099; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_088e6839a1c4c06c5627dfa099" ON public.applications USING btree (job_id, talent_profile_id);


--
-- Name: IDX_0aababfebc5662624a4a66b639; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0aababfebc5662624a4a66b639" ON public.content_reports USING btree (reporter_id);


--
-- Name: IDX_0ac8cc3f3b690c7a1a3da0415d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0ac8cc3f3b690c7a1a3da0415d" ON public.job_risk_assessments USING btree (status);


--
-- Name: IDX_0d3aeaa5767124c32b01cd5cf1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0d3aeaa5767124c32b01cd5cf1" ON public.webhook_receipts USING btree (tx_ref);


--
-- Name: IDX_0ddaf1c9b680460b6dbd3e2c88; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0ddaf1c9b680460b6dbd3e2c88" ON public.applications USING btree (talent_profile_id);


--
-- Name: IDX_0df7941db285ded429c5b09f94; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_0df7941db285ded429c5b09f94" ON public.talent_profiles USING btree (country);


--
-- Name: IDX_109c25f9c6301dc8a0f9c0f39d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_109c25f9c6301dc8a0f9c0f39d" ON public.email_templates USING btree (category);


--
-- Name: IDX_148ee02399918b869f27b9673e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_148ee02399918b869f27b9673e" ON public.notifications USING btree (user_id, status);


--
-- Name: IDX_1559e8a16b828f2e836a231280; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_1559e8a16b828f2e836a231280" ON public.conversation_participants USING btree (conversation_id);


--
-- Name: IDX_169c1f8cff0b849fca48c56f8b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_169c1f8cff0b849fca48c56f8b" ON public.client_profiles USING btree (country);


--
-- Name: IDX_177183f29f438c488b5e8510cd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_177183f29f438c488b5e8510cd" ON public.audit_logs USING btree (actor_id);


--
-- Name: IDX_17e1f528b993c6d55def4cf5be; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_17e1f528b993c6d55def4cf5be" ON public.device_tokens USING btree (user_id);


--
-- Name: IDX_22133395bd13b970ccd0c34ab2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_22133395bd13b970ccd0c34ab2" ON public.messages USING btree (sender_id);


--
-- Name: IDX_26daf5e433d6fb88ee32ce9363; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_26daf5e433d6fb88ee32ce9363" ON public.invoices USING btree (user_id);


--
-- Name: IDX_26eb05139ce60703f60cd1a2bf; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_26eb05139ce60703f60cd1a2bf" ON public.otp_codes USING btree (expires_at);


--
-- Name: IDX_293e1899d9ad0e9e0512095b0c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_293e1899d9ad0e9e0512095b0c" ON public.hire_ratings USING btree (talent_profile_id);


--
-- Name: IDX_2b6d4fc98010e4fb9c4c4b8e6a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_2b6d4fc98010e4fb9c4c4b8e6a" ON public.jobs USING btree (category);


--
-- Name: IDX_2cd10fda8276bb995288acfbfb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_2cd10fda8276bb995288acfbfb" ON public.audit_logs USING btree (created_at);


--
-- Name: IDX_310667f935698fcd8cb319113a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_310667f935698fcd8cb319113a" ON public.notifications USING btree (user_id, created_at);


--
-- Name: IDX_318b850fc020b1e0f8670f66e1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_318b850fc020b1e0f8670f66e1" ON public.otp_codes USING btree (user_id);


--
-- Name: IDX_3197969cb5ed9b2a00252a3c9e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_3197969cb5ed9b2a00252a3c9e" ON public.audit_logs USING btree (severity);


--
-- Name: IDX_33a3c1aba092efeb3552fc1e5f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_33a3c1aba092efeb3552fc1e5f" ON public.talent_profiles USING btree (work_preference);


--
-- Name: IDX_377d4041a495b81ee1a85ae026; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_377d4041a495b81ee1a85ae026" ON public.conversation_participants USING btree (user_id);


--
-- Name: IDX_390b39bb6793e9ec6e1f2464bc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_390b39bb6793e9ec6e1f2464bc" ON public.analytics_events USING btree (event_type, target_type, target_id);


--
-- Name: IDX_419949b82a578d013c4ea4f60d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_419949b82a578d013c4ea4f60d" ON public.job_risk_assessments USING btree (risk_level);


--
-- Name: IDX_41db55a9a5ee94546a5a39c151; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_41db55a9a5ee94546a5a39c151" ON public.work_experiences USING btree (talent_profile_id);


--
-- Name: IDX_464bc6e4aab1176556ee689b3e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_464bc6e4aab1176556ee689b3e" ON public.jobs USING btree (is_boosted);


--
-- Name: IDX_4d5af7ff5ff974915dc83debbc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_4d5af7ff5ff974915dc83debbc" ON public.educations USING btree (talent_profile_id);


--
-- Name: IDX_5152c0aa0f851d9b95972b442e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5152c0aa0f851d9b95972b442e" ON public.invoices USING btree (subscription_id);


--
-- Name: IDX_52536d38843c0d00bd7d6bc103; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_52536d38843c0d00bd7d6bc103" ON public.fraud_signals USING btree (severity);


--
-- Name: IDX_542bfcd136b7ef76af7e4edf1d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_542bfcd136b7ef76af7e4edf1d" ON public.client_profiles USING btree (user_id);


--
-- Name: IDX_5a14377963d24e2e0bf0548db7; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5a14377963d24e2e0bf0548db7" ON public.fraud_signals USING btree (signal_type);


--
-- Name: IDX_5c028b1da2727432316b61ddf0; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5c028b1da2727432316b61ddf0" ON public.job_alerts USING btree (user_id);


--
-- Name: IDX_5c95073788c55298215e03ee21; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5c95073788c55298215e03ee21" ON public.otp_codes USING btree (user_id, type, status);


--
-- Name: IDX_5f0a73d2e1cc0db5557ae257d1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5f0a73d2e1cc0db5557ae257d1" ON public.articles USING btree (status);


--
-- Name: IDX_60acc657c3d37c7705edeff861; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_60acc657c3d37c7705edeff861" ON public.google_gmail_tokens USING btree (user_id);


--
-- Name: IDX_63bdab91c5faf64e4d8227e7ae; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_63bdab91c5faf64e4d8227e7ae" ON public.google_calendar_tokens USING btree (user_id);


--
-- Name: IDX_64c90edc7310c6be7c10c96f67; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_64c90edc7310c6be7c10c96f67" ON public.notification_preferences USING btree (user_id);


--
-- Name: IDX_6ccf973355b70645eff37774de; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_6ccf973355b70645eff37774de" ON public.subscriptions USING btree (status);


--
-- Name: IDX_6d243db595835ee533a382ee58; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_6d243db595835ee533a382ee58" ON public.jobs USING btree (employment_type);


--
-- Name: IDX_6d301d0752c515084bd29c4b27; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_6d301d0752c515084bd29c4b27" ON public.talent_outreach USING btree (talent_profile_id);


--
-- Name: IDX_6d9ec2e62d3e700a867aa60cd2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_6d9ec2e62d3e700a867aa60cd2" ON public.otp_codes USING btree (created_at);


--
-- Name: IDX_6f7a13d016a867d93e90bcb1b6; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_6f7a13d016a867d93e90bcb1b6" ON public.articles USING btree (published_at);


--
-- Name: IDX_6fd294c565b25310629dfc7eb2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_6fd294c565b25310629dfc7eb2" ON public.saved_jobs USING btree (talent_profile_id);


--
-- Name: IDX_7248bbff05f1be2b2bb80e35a5; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_7248bbff05f1be2b2bb80e35a5" ON public.talent_saved_searches USING btree (user_id);


--
-- Name: IDX_74f05927fc5dd3d5258bad5f60; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_74f05927fc5dd3d5258bad5f60" ON public.interviews USING btree (candidate_id);


--
-- Name: IDX_766eaf03c57b40f88a205e0c7e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_766eaf03c57b40f88a205e0c7e" ON public.articles USING btree (created_at);


--
-- Name: IDX_77f7078daea9f2b36e9ff761bd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_77f7078daea9f2b36e9ff761bd" ON public.interviews USING btree (application_id);


--
-- Name: IDX_7a0806a54f0ad9ced3e247cacd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_7a0806a54f0ad9ced3e247cacd" ON public.user_blocks USING btree (blocked_id);


--
-- Name: IDX_7ae24d7c0d1faa93e4461cefda; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_7ae24d7c0d1faa93e4461cefda" ON public.talent_profiles USING btree (open_to_work);


--
-- Name: IDX_7aed7c8457ff7ffbef4cb221d1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_7aed7c8457ff7ffbef4cb221d1" ON public.interviews USING btree (company_id);


--
-- Name: IDX_7aee7554b5b37499216bb01c22; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_7aee7554b5b37499216bb01c22" ON public.email_templates USING btree (status);


--
-- Name: IDX_7f5a1133d251208ad94175ed05; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_7f5a1133d251208ad94175ed05" ON public.certifications USING btree (talent_profile_id);


--
-- Name: IDX_80cf717cbc9bf2177a611f7b62; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_80cf717cbc9bf2177a611f7b62" ON public.pages USING btree (created_at);


--
-- Name: IDX_8125df8c258a7c3eec04880324; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8125df8c258a7c3eec04880324" ON public.user_reports USING btree (status);


--
-- Name: IDX_81ae228585ddb928740f6ba4ba; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_81ae228585ddb928740f6ba4ba" ON public.application_events USING btree (application_id, created_at);


--
-- Name: IDX_838b229a369c6c1c7cb4b74f1f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_838b229a369c6c1c7cb4b74f1f" ON public.account_links USING btree (link_type, link_value);


--
-- Name: IDX_838cff3bf05f29d624655983bb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_838cff3bf05f29d624655983bb" ON public.client_profiles USING btree (industry);


--
-- Name: IDX_856c9df6447463f5a1bbe05cd4; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_856c9df6447463f5a1bbe05cd4" ON public.hire_ratings USING btree (job_id);


--
-- Name: IDX_8584a1974e1ca95f4861d975ff; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8584a1974e1ca95f4861d975ff" ON public.messages USING btree (conversation_id, created_at);


--
-- Name: IDX_8ee114cee92e995a9e75c05cfb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8ee114cee92e995a9e75c05cfb" ON public.applications USING btree (status);


--
-- Name: IDX_9185e4a10f53167d15f23e1720; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_9185e4a10f53167d15f23e1720" ON public.conversations USING btree (last_message_at);


--
-- Name: IDX_95d52cafe172d597df468e507a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_95d52cafe172d597df468e507a" ON public.subscriptions USING btree (plan);


--
-- Name: IDX_96514102a1f0ba3a834613be53; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_96514102a1f0ba3a834613be53" ON public.client_profiles USING btree (verification_status);


--
-- Name: IDX_966297b6ab20c698f4a1ef1ef4; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_966297b6ab20c698f4a1ef1ef4" ON public.job_risk_assessments USING btree (client_profile_id);


--
-- Name: IDX_97672ac88f789774dd47f7c8be; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_97672ac88f789774dd47f7c8be" ON public.users USING btree (email);


--
-- Name: IDX_977e24c520c49436d08e5eeea8; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IDX_977e24c520c49436d08e5eeea8" ON public.device_tokens USING btree (token);


--
-- Name: IDX_9a172dc8f8a2450e8785ef7a90; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_9a172dc8f8a2450e8785ef7a90" ON public.interview_events USING btree (interview_id, created_at);


--
-- Name: IDX_9a63c4c3cdd5b31eeca6984305; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_9a63c4c3cdd5b31eeca6984305" ON public.talent_profiles USING btree (years_of_experience);


--
-- Name: IDX_9a8a82462cab47c73d25f49261; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_9a8a82462cab47c73d25f49261" ON public.notifications USING btree (user_id);


--
-- Name: IDX_9e85e1945c47dfb71042ae5d19; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_9e85e1945c47dfb71042ae5d19" ON public.otp_codes USING btree (email);


--
-- Name: IDX_a09afa22ecf3c7889499c4a9ae; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_a09afa22ecf3c7889499c4a9ae" ON public.interviews USING btree (status);


--
-- Name: IDX_a0c30e3eb9649fe7fbcd336a63; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_a0c30e3eb9649fe7fbcd336a63" ON public.jobs USING btree (status);


--
-- Name: IDX_a358c00ae08bdea24880372d7a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_a358c00ae08bdea24880372d7a" ON public.audit_logs USING btree (target_type, target_id);


--
-- Name: IDX_a6728e66a1a258de9d1c311b97; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_a6728e66a1a258de9d1c311b97" ON public.talent_outreach USING btree (client_user_id);


--
-- Name: IDX_a6f526877e20fc5935bc1c526a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_a6f526877e20fc5935bc1c526a" ON public.job_alerts USING btree (active);


--
-- Name: IDX_a99ac650550679ccd793c564b1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_a99ac650550679ccd793c564b1" ON public.jobs USING btree (created_at);


--
-- Name: IDX_aba05a4338b83bab7a04e0865f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_aba05a4338b83bab7a04e0865f" ON public.pages USING btree (status);


--
-- Name: IDX_ac0f09364e3701d9ed35435288; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ac0f09364e3701d9ed35435288" ON public.invoices USING btree (status);


--
-- Name: IDX_ac853a5c999fbc1906811f73be; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ac853a5c999fbc1906811f73be" ON public.talent_profiles USING btree (employment_type);


--
-- Name: IDX_af5c8a7f3e11e8e646ea0f81a0; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_af5c8a7f3e11e8e646ea0f81a0" ON public.saved_jobs USING btree (job_id);


--
-- Name: IDX_b4c7cd3eeb65058271b4716c7d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_b4c7cd3eeb65058271b4716c7d" ON public.interviews USING btree (job_id);


--
-- Name: IDX_b85e02f9cb9961804a773723bb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_b85e02f9cb9961804a773723bb" ON public.email_templates USING btree (key);


--
-- Name: IDX_ba2db45f65316a8618637034d9; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ba2db45f65316a8618637034d9" ON public.jobs USING btree (client_profile_id);


--
-- Name: IDX_be1ce509154a3e52ffc50c7790; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_be1ce509154a3e52ffc50c7790" ON public.user_reports USING btree (reporter_id);


--
-- Name: IDX_bfdb37ba3f57cfe741207ddda1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_bfdb37ba3f57cfe741207ddda1" ON public.hire_ratings USING btree (client_profile_id);


--
-- Name: IDX_c2ea4262719c2cb9378e9a697d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c2ea4262719c2cb9378e9a697d" ON public.referrals USING btree (status);


--
-- Name: IDX_c47f7966fb8af1fbfa916e2561; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c47f7966fb8af1fbfa916e2561" ON public.device_tokens USING btree (user_id, platform);


--
-- Name: IDX_c5735de7605665c0d137fe045f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c5735de7605665c0d137fe045f" ON public.talent_profiles USING btree (user_id);


--
-- Name: IDX_c719494af502535f3797ea9bc7; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c719494af502535f3797ea9bc7" ON public.talent_profiles USING btree (visibility);


--
-- Name: IDX_c8608fbc2e1eef48d56ccd6258; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c8608fbc2e1eef48d56ccd6258" ON public.otp_codes USING btree (status);


--
-- Name: IDX_c894972835881fad046e1d5ed9; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c894972835881fad046e1d5ed9" ON public.fraud_signals USING btree (status);


--
-- Name: IDX_ca5cf2fce11e3f43c09b2d0077; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ca5cf2fce11e3f43c09b2d0077" ON public.analytics_events USING btree (event_type, created_at);


--
-- Name: IDX_caf3eea194d9afd116baaa178c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_caf3eea194d9afd116baaa178c" ON public.webhook_receipts USING btree (transaction_id);


--
-- Name: IDX_ccdc53a30c3b558cb58b32070e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ccdc53a30c3b558cb58b32070e" ON public.interviews USING btree (google_event_id);


--
-- Name: IDX_ce46da62a5e412ebd1c0cf332e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ce46da62a5e412ebd1c0cf332e" ON public.articles USING btree (category);


--
-- Name: IDX_cee5459245f652b75eb2759b4c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_cee5459245f652b75eb2759b4c" ON public.audit_logs USING btree (action);


--
-- Name: IDX_cf96219f611afc3dc674f05477; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_cf96219f611afc3dc674f05477" ON public.otp_codes USING btree (type);


--
-- Name: IDX_d06ec4c1d1e7b43008ecd7bd61; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_d06ec4c1d1e7b43008ecd7bd61" ON public.talent_outreach USING btree (talent_user_id);


--
-- Name: IDX_d0a95ef8a28188364c546eb65c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_d0a95ef8a28188364c546eb65c" ON public.subscriptions USING btree (user_id);


--
-- Name: IDX_d5e5b7675346fd7a667a766ceb; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_d5e5b7675346fd7a667a766ceb" ON public.content_reports USING btree (target_type, target_id);


--
-- Name: IDX_d6c82edbecf4f6409b579e78b0; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_d6c82edbecf4f6409b579e78b0" ON public.account_links USING btree (user_id);


--
-- Name: IDX_d7b79723d527b6ed5af7b6f43f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_d7b79723d527b6ed5af7b6f43f" ON public.user_reports USING btree (reported_id);


--
-- Name: IDX_d8f1d3d981f466e0b056cd203c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_d8f1d3d981f466e0b056cd203c" ON public.interviews USING btree (scheduled_at);


--
-- Name: IDX_d95771d4b5fb076df5e63088e2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_d95771d4b5fb076df5e63088e2" ON public.interview_participants USING btree (interview_id);


--
-- Name: IDX_da154395b908e082e4e8e1c48c; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_da154395b908e082e4e8e1c48c" ON public.client_profiles USING btree (company_name);


--
-- Name: IDX_dcb68b1d7e41b2ff454766b65e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_dcb68b1d7e41b2ff454766b65e" ON public.talent_profiles USING btree (last_active_at);


--
-- Name: IDX_dfcd8a81016d1de587fbd2d70b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_dfcd8a81016d1de587fbd2d70b" ON public.user_blocks USING btree (blocker_id);


--
-- Name: IDX_e6b312537f3079c71b634ff3e3; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_e6b312537f3079c71b634ff3e3" ON public.analytics_events USING btree (target_type, target_id, created_at);


--
-- Name: IDX_ec4970e90eebcc7a16efb37816; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_ec4970e90eebcc7a16efb37816" ON public.content_reports USING btree (status);


--
-- Name: IDX_f22fe2d80ba24b8d6409e8592e; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_f22fe2d80ba24b8d6409e8592e" ON public.interview_participants USING btree (profile_id);


--
-- Name: IDX_f40d20b7624c5d8e268bf381c3; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_f40d20b7624c5d8e268bf381c3" ON public.fraud_signals USING btree (created_at);


--
-- Name: IDX_f8aa5a0ec5345433ba253a7eaa; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_f8aa5a0ec5345433ba253a7eaa" ON public.notifications USING btree (type, status);


--
-- Name: idx_user_follows_followed; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_follows_followed ON public.user_follows USING btree (followed_id, follower_id);


--
-- Name: idx_user_follows_follower; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_follows_follower ON public.user_follows USING btree (follower_id, followed_id);


--
-- Name: fraud_signals FK_0152d2abe272fe6f19781e8aa38; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fraud_signals
    ADD CONSTRAINT "FK_0152d2abe272fe6f19781e8aa38" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: referrals FK_01b50ed733693a4b307e5282920; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT "FK_01b50ed733693a4b307e5282920" FOREIGN KEY (partner_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: job_risk_assessments FK_09ba7e16e921bd4044c43cfe51c; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_risk_assessments
    ADD CONSTRAINT "FK_09ba7e16e921bd4044c43cfe51c" FOREIGN KEY (reviewed_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: content_reports FK_0aababfebc5662624a4a66b639b; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_reports
    ADD CONSTRAINT "FK_0aababfebc5662624a4a66b639b" FOREIGN KEY (reporter_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: applications FK_0ddaf1c9b680460b6dbd3e2c88e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT "FK_0ddaf1c9b680460b6dbd3e2c88e" FOREIGN KEY (talent_profile_id) REFERENCES public.talent_profiles(id) ON DELETE CASCADE;


--
-- Name: conversation_participants FK_1559e8a16b828f2e836a2312800; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_participants
    ADD CONSTRAINT "FK_1559e8a16b828f2e836a2312800" FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE;


--
-- Name: audit_logs FK_177183f29f438c488b5e8510cdb; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "FK_177183f29f438c488b5e8510cdb" FOREIGN KEY (actor_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: device_tokens FK_17e1f528b993c6d55def4cf5bea; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_tokens
    ADD CONSTRAINT "FK_17e1f528b993c6d55def4cf5bea" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: hire_ratings FK_196a224e280ed5b97f3df1daaa2; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hire_ratings
    ADD CONSTRAINT "FK_196a224e280ed5b97f3df1daaa2" FOREIGN KEY (application_id) REFERENCES public.applications(id) ON DELETE CASCADE;


--
-- Name: messages FK_22133395bd13b970ccd0c34ab22; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT "FK_22133395bd13b970ccd0c34ab22" FOREIGN KEY (sender_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: invoices FK_26daf5e433d6fb88ee32ce93637; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT "FK_26daf5e433d6fb88ee32ce93637" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: hire_ratings FK_293e1899d9ad0e9e0512095b0ce; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hire_ratings
    ADD CONSTRAINT "FK_293e1899d9ad0e9e0512095b0ce" FOREIGN KEY (talent_profile_id) REFERENCES public.talent_profiles(id) ON DELETE CASCADE;


--
-- Name: analytics_events FK_2dc94b8f6f15a8b59747a76ef74; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_events
    ADD CONSTRAINT "FK_2dc94b8f6f15a8b59747a76ef74" FOREIGN KEY (actor_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: otp_codes FK_318b850fc020b1e0f8670f66e12; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.otp_codes
    ADD CONSTRAINT "FK_318b850fc020b1e0f8670f66e12" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: conversation_participants FK_377d4041a495b81ee1a85ae026f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversation_participants
    ADD CONSTRAINT "FK_377d4041a495b81ee1a85ae026f" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: messages FK_3bc55a7c3f9ed54b520bb5cfe23; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT "FK_3bc55a7c3f9ed54b520bb5cfe23" FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE CASCADE;


--
-- Name: work_experiences FK_41db55a9a5ee94546a5a39c1514; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.work_experiences
    ADD CONSTRAINT "FK_41db55a9a5ee94546a5a39c1514" FOREIGN KEY (talent_profile_id) REFERENCES public.talent_profiles(id) ON DELETE CASCADE;


--
-- Name: educations FK_4d5af7ff5ff974915dc83debbce; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.educations
    ADD CONSTRAINT "FK_4d5af7ff5ff974915dc83debbce" FOREIGN KEY (talent_profile_id) REFERENCES public.talent_profiles(id) ON DELETE CASCADE;


--
-- Name: invoices FK_5152c0aa0f851d9b95972b442e0; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT "FK_5152c0aa0f851d9b95972b442e0" FOREIGN KEY (subscription_id) REFERENCES public.subscriptions(id) ON DELETE SET NULL;


--
-- Name: job_risk_assessments FK_532b472dba00a2c66c6a769cc1e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_risk_assessments
    ADD CONSTRAINT "FK_532b472dba00a2c66c6a769cc1e" FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- Name: client_profiles FK_542bfcd136b7ef76af7e4edf1d7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_profiles
    ADD CONSTRAINT "FK_542bfcd136b7ef76af7e4edf1d7" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: application_events FK_58159d663fba2a48144c5ed3f4d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.application_events
    ADD CONSTRAINT "FK_58159d663fba2a48144c5ed3f4d" FOREIGN KEY (application_id) REFERENCES public.applications(id) ON DELETE CASCADE;


--
-- Name: fraud_signals FK_59730f532d1c01135a201ffc256; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fraud_signals
    ADD CONSTRAINT "FK_59730f532d1c01135a201ffc256" FOREIGN KEY (reviewed_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: job_alerts FK_5c028b1da2727432316b61ddf03; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_alerts
    ADD CONSTRAINT "FK_5c028b1da2727432316b61ddf03" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: google_gmail_tokens FK_60acc657c3d37c7705edeff8619; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_gmail_tokens
    ADD CONSTRAINT "FK_60acc657c3d37c7705edeff8619" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: google_calendar_tokens FK_63bdab91c5faf64e4d8227e7ae2; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_calendar_tokens
    ADD CONSTRAINT "FK_63bdab91c5faf64e4d8227e7ae2" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: notification_preferences FK_64c90edc7310c6be7c10c96f675; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT "FK_64c90edc7310c6be7c10c96f675" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: articles FK_6515da4dff8db423ce4eb841490; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.articles
    ADD CONSTRAINT "FK_6515da4dff8db423ce4eb841490" FOREIGN KEY (author_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: conversations FK_652cf9df5b1c389e6fe0286f3c5; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT "FK_652cf9df5b1c389e6fe0286f3c5" FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE SET NULL;


--
-- Name: talent_outreach FK_6d301d0752c515084bd29c4b272; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.talent_outreach
    ADD CONSTRAINT "FK_6d301d0752c515084bd29c4b272" FOREIGN KEY (talent_profile_id) REFERENCES public.talent_profiles(id) ON DELETE CASCADE;


--
-- Name: referrals FK_6e8e92ccfe617224a7f30adb6b3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referrals
    ADD CONSTRAINT "FK_6e8e92ccfe617224a7f30adb6b3" FOREIGN KEY (referred_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: saved_jobs FK_6fd294c565b25310629dfc7eb25; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_jobs
    ADD CONSTRAINT "FK_6fd294c565b25310629dfc7eb25" FOREIGN KEY (talent_profile_id) REFERENCES public.talent_profiles(id) ON DELETE CASCADE;


--
-- Name: talent_saved_searches FK_7248bbff05f1be2b2bb80e35a54; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.talent_saved_searches
    ADD CONSTRAINT "FK_7248bbff05f1be2b2bb80e35a54" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: interviews FK_74f05927fc5dd3d5258bad5f609; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interviews
    ADD CONSTRAINT "FK_74f05927fc5dd3d5258bad5f609" FOREIGN KEY (candidate_id) REFERENCES public.talent_profiles(id) ON DELETE CASCADE;


--
-- Name: interviews FK_77f7078daea9f2b36e9ff761bd1; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interviews
    ADD CONSTRAINT "FK_77f7078daea9f2b36e9ff761bd1" FOREIGN KEY (application_id) REFERENCES public.applications(id) ON DELETE CASCADE;


--
-- Name: user_blocks FK_7a0806a54f0ad9ced3e247cacd1; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_blocks
    ADD CONSTRAINT "FK_7a0806a54f0ad9ced3e247cacd1" FOREIGN KEY (blocked_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: interviews FK_7aed7c8457ff7ffbef4cb221d1f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interviews
    ADD CONSTRAINT "FK_7aed7c8457ff7ffbef4cb221d1f" FOREIGN KEY (company_id) REFERENCES public.client_profiles(id) ON DELETE CASCADE;


--
-- Name: content_reports FK_7d6e4bdb04ebe4ee238a9ac76b9; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_reports
    ADD CONSTRAINT "FK_7d6e4bdb04ebe4ee238a9ac76b9" FOREIGN KEY (admin_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: certifications FK_7f5a1133d251208ad94175ed051; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.certifications
    ADD CONSTRAINT "FK_7f5a1133d251208ad94175ed051" FOREIGN KEY (talent_profile_id) REFERENCES public.talent_profiles(id) ON DELETE CASCADE;


--
-- Name: conversations FK_81d92d15c62b3fff79c617c9043; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT "FK_81d92d15c62b3fff79c617c9043" FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: hire_ratings FK_856c9df6447463f5a1bbe05cd4e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hire_ratings
    ADD CONSTRAINT "FK_856c9df6447463f5a1bbe05cd4e" FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- Name: applications FK_8aba14d7f098c23ba06d8693235; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.applications
    ADD CONSTRAINT "FK_8aba14d7f098c23ba06d8693235" FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- Name: job_risk_assessments FK_966297b6ab20c698f4a1ef1ef4f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_risk_assessments
    ADD CONSTRAINT "FK_966297b6ab20c698f4a1ef1ef4f" FOREIGN KEY (client_profile_id) REFERENCES public.client_profiles(id) ON DELETE CASCADE;


--
-- Name: notifications FK_9a8a82462cab47c73d25f49261f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT "FK_9a8a82462cab47c73d25f49261f" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: talent_outreach FK_a6728e66a1a258de9d1c311b970; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.talent_outreach
    ADD CONSTRAINT "FK_a6728e66a1a258de9d1c311b970" FOREIGN KEY (client_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: interview_events FK_a70d5806c98d52e907f654ebdd7; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interview_events
    ADD CONSTRAINT "FK_a70d5806c98d52e907f654ebdd7" FOREIGN KEY (interview_id) REFERENCES public.interviews(id) ON DELETE CASCADE;


--
-- Name: saved_jobs FK_af5c8a7f3e11e8e646ea0f81a04; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_jobs
    ADD CONSTRAINT "FK_af5c8a7f3e11e8e646ea0f81a04" FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- Name: interviews FK_b4c7cd3eeb65058271b4716c7d9; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interviews
    ADD CONSTRAINT "FK_b4c7cd3eeb65058271b4716c7d9" FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- Name: jobs FK_ba2db45f65316a8618637034d9b; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT "FK_ba2db45f65316a8618637034d9b" FOREIGN KEY (client_profile_id) REFERENCES public.client_profiles(id) ON DELETE CASCADE;


--
-- Name: user_reports FK_be1ce509154a3e52ffc50c77904; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_reports
    ADD CONSTRAINT "FK_be1ce509154a3e52ffc50c77904" FOREIGN KEY (reporter_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: hire_ratings FK_bfdb37ba3f57cfe741207ddda1d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hire_ratings
    ADD CONSTRAINT "FK_bfdb37ba3f57cfe741207ddda1d" FOREIGN KEY (client_profile_id) REFERENCES public.client_profiles(id) ON DELETE CASCADE;


--
-- Name: talent_profiles FK_c5735de7605665c0d137fe045fa; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.talent_profiles
    ADD CONSTRAINT "FK_c5735de7605665c0d137fe045fa" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: talent_outreach FK_d06ec4c1d1e7b43008ecd7bd617; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.talent_outreach
    ADD CONSTRAINT "FK_d06ec4c1d1e7b43008ecd7bd617" FOREIGN KEY (talent_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: subscriptions FK_d0a95ef8a28188364c546eb65c1; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT "FK_d0a95ef8a28188364c546eb65c1" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_follows FK_d1c60ce6211712ba833df9ccd6e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_follows
    ADD CONSTRAINT "FK_d1c60ce6211712ba833df9ccd6e" FOREIGN KEY (followed_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: users FK_d2dbc280ebc69071c0846c87019; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "FK_d2dbc280ebc69071c0846c87019" FOREIGN KEY (invited_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: account_links FK_d6c82edbecf4f6409b579e78b0d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_links
    ADD CONSTRAINT "FK_d6c82edbecf4f6409b579e78b0d" FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_reports FK_d7b79723d527b6ed5af7b6f43f5; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_reports
    ADD CONSTRAINT "FK_d7b79723d527b6ed5af7b6f43f5" FOREIGN KEY (reported_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: interview_participants FK_d95771d4b5fb076df5e63088e27; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.interview_participants
    ADD CONSTRAINT "FK_d95771d4b5fb076df5e63088e27" FOREIGN KEY (interview_id) REFERENCES public.interviews(id) ON DELETE CASCADE;


--
-- Name: user_blocks FK_dfcd8a81016d1de587fbd2d70bf; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_blocks
    ADD CONSTRAINT "FK_dfcd8a81016d1de587fbd2d70bf" FOREIGN KEY (blocker_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_reports FK_ece8f12ef32d6f2f16e1db6f319; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_reports
    ADD CONSTRAINT "FK_ece8f12ef32d6f2f16e1db6f319" FOREIGN KEY (admin_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: user_follows FK_f7af3bf8f2dcba61b4adc108239; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_follows
    ADD CONSTRAINT "FK_f7af3bf8f2dcba61b4adc108239" FOREIGN KEY (follower_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--
\endif
