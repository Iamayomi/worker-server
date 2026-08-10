import {
  CommunityRole,
  CommunityVisibility,
  CommunityStatus,
  CommunityPostStatus,
  CommunityMemberStatus,
  CommunityPostPolicy,
  CommunityEventType,
  CommunityEventStatus,
  EventRsvpStatus,
  CommunityCommentStatus,
} from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

// ============================================
// ENTITY PROPS
// ============================================

export interface CommunityProps {
  id?: string;
  name: string;
  description?: string;
  cover_image?: string;
  visibility: CommunityVisibility;
  post_policy: CommunityPostPolicy;
  status: CommunityStatus;
  owner_id: string;
  member_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface CommunityMemberProps {
  id?: string;
  community_id: string;
  user_id: string;
  role: CommunityRole;
  status: CommunityMemberStatus;
  created_at: Date;
  updated_at: Date;
}

export interface CommunityPostProps {
  id?: string;
  community_id: string;
  author_id: string;
  content: string;
  media_urls: string[];
  is_member_post: boolean;
  status: CommunityPostStatus;
  like_count: number;
  comment_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface CommunityCommentProps {
  id?: string;
  post_id: string;
  author_id: string;
  content: string;
  status: CommunityCommentStatus;
  created_at: Date;
  updated_at: Date;
}

export interface CommunityEventProps {
  id?: string;
  community_id: string;
  organizer_id: string;
  title: string;
  description?: string;
  event_type: CommunityEventType;
  location?: string;
  meet_link?: string;
  starts_at: Date;
  ends_at?: Date;
  max_attendees?: number;
  status: CommunityEventStatus;
  going_count: number;
  interested_count: number;
  reminder_sent_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface EventRsvpProps {
  id?: string;
  event_id: string;
  user_id: string;
  response: EventRsvpStatus;
  created_at: Date;
  updated_at: Date;
}

export interface CommunityPostLikeProps {
  id?: string;
  post_id: string;
  user_id: string;
  created_at: Date;
}

// ============================================
// AUTHOR / ENRICHMENT
// ============================================

export interface AuthorSummary {
  userId: string;
  name: string;
  email?: string;
  avatarUrl?: string | null;
}

export interface CommunityActor {
  userId: string;
  roles?: string[];
}

// ============================================
// ENTITY DATA
// ============================================

export interface CommunityData {
  id: string;
  name: string;
  description?: string;
  coverImage?: string;
  visibility: CommunityVisibility;
  postPolicy: CommunityPostPolicy;
  status: CommunityStatus;
  ownerId: string;
  memberCount: number;
  isMember?: boolean;
  role?: CommunityRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommunityMemberData {
  id: string;
  communityId: string;
  userId: string;
  role: CommunityRole;
  status: CommunityMemberStatus;
  name?: string;
  email?: string;
  avatarUrl?: string | null;
  joinedAt: Date;
}

export interface CommunityPostData {
  id: string;
  communityId: string;
  authorId: string;
  content: string;
  mediaUrls: string[];
  isMemberPost: boolean;
  status: CommunityPostStatus;
  likeCount: number;
  commentCount: number;
  isLikedByUser?: boolean;
  author?: AuthorSummary;
  communityName?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommunityCommentData {
  id: string;
  postId: string;
  authorId: string;
  content: string;
  status: CommunityCommentStatus;
  author?: AuthorSummary;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommunityEventData {
  id: string;
  communityId: string;
  organizerId: string;
  title: string;
  description?: string;
  eventType: CommunityEventType;
  location?: string;
  meetLink?: string;
  startsAt: Date;
  endsAt?: Date;
  maxAttendees?: number;
  status: CommunityEventStatus;
  goingCount: number;
  interestedCount: number;
  reminderSentAt?: Date;
  communityName?: string;
  organizer?: AuthorSummary;
  myRsvp?: EventRsvpStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventRsvpData {
  id: string;
  eventId: string;
  userId: string;
  response: EventRsvpStatus;
  user?: AuthorSummary;
  createdAt: Date;
}

export type FeedItemData =
  | { type: "post"; post: CommunityPostData }
  | { type: "event"; event: CommunityEventData };

// ============================================
// USE CASE RESPONSE DATA
// ============================================

export interface CommunityResponseData {
  community: CommunityData;
}

export interface ListCommunitiesData {
  communities: CommunityData[];
  pagination: PaginationMeta;
}

export interface CommunityMemberResponseData {
  member: CommunityMemberData;
}

export interface ListMembersData {
  members: CommunityMemberData[];
  pagination: PaginationMeta;
}

export interface MembershipData {
  isMember: boolean;
  role?: CommunityRole;
  memberCount: number;
}

export interface PostResponseData {
  post: CommunityPostData;
}

export interface ListPostsData {
  posts: CommunityPostData[];
  pagination: PaginationMeta;
}

export interface LikeResponseData {
  postId: string;
  liked: boolean;
  likeCount: number;
}

export interface CommentResponseData {
  comment: CommunityCommentData;
}

export interface ListCommentsData {
  comments: CommunityCommentData[];
  pagination: PaginationMeta;
}

export interface EventResponseData {
  event: CommunityEventData;
}

export interface ListEventsData {
  events: CommunityEventData[];
  pagination: PaginationMeta;
}

export interface RsvpResponseData {
  rsvp: EventRsvpData;
  goingCount: number;
  interestedCount: number;
}

export interface ListRsvpsData {
  rsvps: EventRsvpData[];
  pagination: PaginationMeta;
}

export interface FeedData {
  items: FeedItemData[];
  pagination: PaginationMeta;
}

export interface TrendingData {
  posts: CommunityPostData[];
  pagination: PaginationMeta;
}
