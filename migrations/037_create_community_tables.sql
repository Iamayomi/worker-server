-- =====================================================
-- 037_create_community_tables.sql
-- Community, membership, posts, comments, events, RSVPs, likes
-- =====================================================

-- Communities
CREATE TABLE IF NOT EXISTS "communities" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    cover_image TEXT,
    visibility VARCHAR(20) NOT NULL DEFAULT 'public',
    post_policy VARCHAR(20) NOT NULL DEFAULT 'members_only',
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    owner_id UUID NOT NULL,
    member_count INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_communities_name
    ON "communities" (name);
CREATE INDEX IF NOT EXISTS idx_communities_owner
    ON "communities" (owner_id);
CREATE INDEX IF NOT EXISTS idx_communities_status
    ON "communities" (status);

ALTER TABLE "communities"
    ADD CONSTRAINT fk_communities_owner FOREIGN KEY (owner_id) REFERENCES "users" (id) ON DELETE CASCADE;

-- Community members
CREATE TABLE IF NOT EXISTS "community_members" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL,
    user_id UUID NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'member',
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_community_members_pair
    ON "community_members" (community_id, user_id);
CREATE INDEX IF NOT EXISTS idx_community_members_user
    ON "community_members" (user_id);
CREATE INDEX IF NOT EXISTS idx_community_members_status
    ON "community_members" (status);

ALTER TABLE "community_members"
    ADD CONSTRAINT fk_community_members_community FOREIGN KEY (community_id) REFERENCES "communities" (id) ON DELETE CASCADE;
ALTER TABLE "community_members"
    ADD CONSTRAINT fk_community_members_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;

-- Community posts
CREATE TABLE IF NOT EXISTS "community_posts" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL,
    author_id UUID NOT NULL,
    content TEXT NOT NULL,
    media_urls TEXT[] DEFAULT '{}',
    is_member_post BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(20) NOT NULL DEFAULT 'published',
    like_count INT NOT NULL DEFAULT 0,
    comment_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_community_posts_community
    ON "community_posts" (community_id);
CREATE INDEX IF NOT EXISTS idx_community_posts_author
    ON "community_posts" (author_id);
CREATE INDEX IF NOT EXISTS idx_community_posts_created
    ON "community_posts" (created_at);

ALTER TABLE "community_posts"
    ADD CONSTRAINT fk_community_posts_community FOREIGN KEY (community_id) REFERENCES "communities" (id) ON DELETE CASCADE;
ALTER TABLE "community_posts"
    ADD CONSTRAINT fk_community_posts_author FOREIGN KEY (author_id) REFERENCES "users" (id) ON DELETE CASCADE;

-- Community post likes
CREATE TABLE IF NOT EXISTS "community_post_likes" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL,
    user_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_community_post_likes_pair
    ON "community_post_likes" (post_id, user_id);
CREATE INDEX IF NOT EXISTS idx_community_post_likes_user
    ON "community_post_likes" (user_id);

ALTER TABLE "community_post_likes"
    ADD CONSTRAINT fk_community_post_likes_post FOREIGN KEY (post_id) REFERENCES "community_posts" (id) ON DELETE CASCADE;
ALTER TABLE "community_post_likes"
    ADD CONSTRAINT fk_community_post_likes_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;

-- Community comments
CREATE TABLE IF NOT EXISTS "community_comments" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL,
    author_id UUID NOT NULL,
    content TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'published',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_community_comments_post
    ON "community_comments" (post_id);
CREATE INDEX IF NOT EXISTS idx_community_comments_author
    ON "community_comments" (author_id);

ALTER TABLE "community_comments"
    ADD CONSTRAINT fk_community_comments_post FOREIGN KEY (post_id) REFERENCES "community_posts" (id) ON DELETE CASCADE;
ALTER TABLE "community_comments"
    ADD CONSTRAINT fk_community_comments_author FOREIGN KEY (author_id) REFERENCES "users" (id) ON DELETE CASCADE;

-- Community events
CREATE TABLE IF NOT EXISTS "community_events" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL,
    organizer_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    event_type VARCHAR(20) NOT NULL,
    location VARCHAR(500),
    meet_link VARCHAR(500),
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ,
    max_attendees INT,
    status VARCHAR(20) NOT NULL DEFAULT 'published',
    going_count INT NOT NULL DEFAULT 0,
    interested_count INT NOT NULL DEFAULT 0,
    reminder_sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_community_events_community
    ON "community_events" (community_id);
CREATE INDEX IF NOT EXISTS idx_community_events_organizer
    ON "community_events" (organizer_id);
CREATE INDEX IF NOT EXISTS idx_community_events_starts
    ON "community_events" (starts_at);

ALTER TABLE "community_events"
    ADD CONSTRAINT fk_community_events_community FOREIGN KEY (community_id) REFERENCES "communities" (id) ON DELETE CASCADE;
ALTER TABLE "community_events"
    ADD CONSTRAINT fk_community_events_organizer FOREIGN KEY (organizer_id) REFERENCES "users" (id) ON DELETE CASCADE;

-- Event RSVPs
CREATE TABLE IF NOT EXISTS "event_rsvps" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL,
    user_id UUID NOT NULL,
    response VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_event_rsvps_pair
    ON "event_rsvps" (event_id, user_id);
CREATE INDEX IF NOT EXISTS idx_event_rsvps_user
    ON "event_rsvps" (user_id);

ALTER TABLE "event_rsvps"
    ADD CONSTRAINT fk_event_rsvps_event FOREIGN KEY (event_id) REFERENCES "community_events" (id) ON DELETE CASCADE;
ALTER TABLE "event_rsvps"
    ADD CONSTRAINT fk_event_rsvps_user FOREIGN KEY (user_id) REFERENCES "users" (id) ON DELETE CASCADE;
