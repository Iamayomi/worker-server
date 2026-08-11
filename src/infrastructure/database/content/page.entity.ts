import { Entity, Column, Unique, Index } from "typeorm";
import { Collections, ContentStatus } from "@/common";
import { BaseEntity } from "../base";

export interface PageSection {
  heading?: string;
  body?: string;
  bullets?: string[];
}

@Entity(Collections.PAGES)
@Unique(["slug"])
@Index(["status"])
@Index(["created_at"])
export class Page extends BaseEntity {
  @Column({ type: "varchar", length: 100 })
  slug: string;

  @Column({ type: "varchar", length: 255 })
  title: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  hero_title?: string;

  @Column({ type: "text", nullable: true })
  hero_subtitle?: string;

  @Column({ type: "varchar", length: 500, nullable: true })
  hero_image?: string;

  @Column({ type: "jsonb", default: () => "'[]'" })
  sections: PageSection[];

  @Column({ type: "varchar", length: 20, default: ContentStatus.PUBLISHED })
  status: ContentStatus;
}
