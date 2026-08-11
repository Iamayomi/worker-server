import { ContentStatus } from "@/common";
import { PaginationMeta } from "@/common/utils/query-builder.util";

export interface PageSection {
  heading?: string;
  body?: string;
  bullets?: string[];
}

export interface PageProps {
  id?: string;
  slug: string;
  title: string;
  hero_title?: string;
  hero_subtitle?: string;
  hero_image?: string;
  sections: PageSection[];
  status: ContentStatus;
  created_at: Date;
  updated_at: Date;
}

export interface PageData {
  id: string;
  slug: string;
  title: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroImage?: string;
  sections: PageSection[];
  status: ContentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListPagesData {
  pages: PageData[];
  pagination: PaginationMeta;
}
