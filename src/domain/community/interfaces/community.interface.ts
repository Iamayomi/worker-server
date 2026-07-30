import { PaginationMetadata } from "@/common";

export interface CommunityProps {
  id?: string;
  created_by: string;
  name: string;
  description?: string;
  cover_image?: string;
  is_public: boolean;
  member_count?: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface PostProps {
  id?: string;
  community_id: string;
  author_id: string;
  title: string;
  content: string;
  media_urls?: string[];
  comment_count?: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface CommentProps {
  id?: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at?: Date;
}

export interface CommunityData {
  id: string;
  createdBy: string;
  name: string;
  description?: string;
  coverImage?: string;
  isPublic: boolean;
  memberCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PostData {
  id: string;
  communityId: string;
  authorId: string;
  title: string;
  content: string;
  mediaUrls?: string[];
  commentCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommentData {
  id: string;
  postId: string;
  authorId: string;
  content: string;
  createdAt: Date;
}

export interface CreatedData {
  id: string;
}

export interface SuccessData {
  success: boolean;
}

export type CreateCommentData = CreatedData;
export type CreateCommunityData = CreatedData;
export type CreatePostData = CreatedData;
export type DeleteCommentData = SuccessData;
export type DeleteCommunityData = SuccessData;
export type DeletePostData = SuccessData;
export type JoinCommunityData = SuccessData;
export type LeaveCommunityData = SuccessData;
export type GetCommunityData = CommunityData;
export type UpdateCommunityData = CommunityData;
export type UpdatePostData = PostData;
export type UpdateCommentData = CommentData;

export interface FeedData {
  posts: PostData[];
  pagination: PaginationMetadata;
}

export interface ListCommentsData {
  items: CommentData[];
  pagination: PaginationMetadata;
}

export type ListCommunitiesData = CommunityData[];

export interface ListPostsData {
  items: PostData[];
  pagination: PaginationMetadata;
}
