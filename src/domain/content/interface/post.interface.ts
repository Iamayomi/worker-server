import { PostStatus } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface PostProps {
  id?: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  cover_image?: string;
  category?: string;
  tags: string[];
  status: PostStatus;
  author_id?: string;
  published_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface PostData {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  coverImage?: string;
  category?: string;
  tags: string[];
  status: PostStatus;
  authorId?: string;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListPostsData {
  posts: PostData[];
  pagination: PaginationMeta;
}
