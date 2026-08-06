import { AccountType } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface FollowProps {
  id?: string;
  follower_id: string;
  followed_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface FollowData {
  id: string;
  follower_id: string;
  followed_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface FollowUserData {
  id: string;
  userId: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  accountType?: AccountType;
}

// ============================================
// USE CASE RESPONSE DATA
// ============================================

export interface FollowUserResponseData {
  follow: FollowData;
  message?: string;
}

export interface UnfollowUserData {
  message: string;
}

export interface GetFollowStatusData {
  isFollowing: boolean;
  followerCount: number;
  followingCount: number;
}

export interface ListFollowsData {
  follows: FollowUserData[];
  pagination: PaginationMeta;
}
