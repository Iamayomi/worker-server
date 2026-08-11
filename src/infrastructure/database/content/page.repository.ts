import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Page, PageSection } from "./page.entity";
import { Page as DomainPage } from "@/domain/content/entities/page.entity";
import { PageData } from "@/domain/content/interface/page.interface";
import { TypeOrmBaseRepository } from "../base";
import { ContentStatus } from "@/common";

export interface PageListRow {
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

@Injectable()
export class PageRepository extends TypeOrmBaseRepository<Page> {
  constructor(
    @InjectRepository(Page)
    private readonly repo: Repository<Page>,
  ) {
    super(repo);
  }

  async findBySlug(slug: string): Promise<Page | null> {
    return this.repo.findOne({ where: { slug } });
  }

  async findBySlugExcluding(
    slug: string,
    excludeId: string,
  ): Promise<Page | null> {
    return this.repo
      .createQueryBuilder("page")
      .where("page.slug = :slug", { slug })
      .andWhere("page.id != :excludeId", { excludeId })
      .andWhere("page.deleted_at IS NULL")
      .getOne();
  }

  async search(params: {
    page: number;
    limit: number;
    sort?: "newest" | "oldest";
    status?: ContentStatus;
  }): Promise<{ items: PageListRow[]; total: number }> {
    const qb = this.repo
      .createQueryBuilder("page")
      .where("page.deleted_at IS NULL");

    if (params.status) {
      qb.andWhere("page.status = :status", { status: params.status });
    }

    const total = await qb.clone().getCount();

    qb.orderBy("page.created_at", params.sort === "oldest" ? "ASC" : "DESC");
    const rows = await qb
      .select([
        "page.id AS id",
        "page.slug AS slug",
        "page.title AS title",
        'page.hero_title AS "heroTitle"',
        'page.hero_subtitle AS "heroSubtitle"',
        'page.hero_image AS "heroImage"',
        "page.sections AS sections",
        "page.status AS status",
        'page.created_at AS "createdAt"',
        'page.updated_at AS "updatedAt"',
      ])
      .offset((params.page - 1) * params.limit)
      .limit(params.limit)
      .getRawMany();

    return { items: rows.map(row => this.mapRow(row)), total };
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.repo.softDelete({ id });
    return (result.affected || 0) > 0;
  }

  toData(row: PageListRow): PageData {
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      heroTitle: row.heroTitle,
      heroSubtitle: row.heroSubtitle,
      heroImage: row.heroImage,
      sections: row.sections ?? [],
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  toDomain(entity: Page): DomainPage {
    return DomainPage.fromPersistence({
      id: entity.id,
      slug: entity.slug,
      title: entity.title,
      hero_title: entity.hero_title,
      hero_subtitle: entity.hero_subtitle,
      hero_image: entity.hero_image,
      sections: entity.sections ?? [],
      status: entity.status,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }

  async save(domain: DomainPage): Promise<DomainPage> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("DomainPage not found");
    Object.assign(entity, {
      slug: props.slug,
      title: props.title,
      hero_title: props.hero_title,
      hero_subtitle: props.hero_subtitle,
      hero_image: props.hero_image,
      sections: props.sections,
      status: props.status,
    });
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  private mapRow(row: any): PageListRow {
    let sections: PageSection[] = [];
    if (typeof row.sections === "string") {
      try {
        sections = JSON.parse(row.sections);
      } catch {
        sections = [];
      }
    } else if (Array.isArray(row.sections)) {
      sections = row.sections;
    }
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      heroTitle: row.heroTitle ?? undefined,
      heroSubtitle: row.heroSubtitle ?? undefined,
      heroImage: row.heroImage ?? undefined,
      sections,
      status: row.status,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt),
    };
  }
}
