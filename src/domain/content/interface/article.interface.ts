import { ContentStatus } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface ArticleProps {
  id?: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  cover_image?: string;
  category?: string;
  tags: string[];
  status: ContentStatus;
  author_id?: string;
  published_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface ArticleData {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  coverImage?: string;
  category?: string;
  tags: string[];
  status: ContentStatus;
  authorId?: string;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListArticlesData {
  articles: ArticleData[];
  pagination: PaginationMeta;
}
