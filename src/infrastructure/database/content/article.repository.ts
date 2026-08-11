import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Article } from "./article.entity";
import { Article as DomainArticle } from "@/domain/content/entities/article.entity";
import { ArticleData } from "@/domain/content/interface/article.interface";
import { TypeOrmBaseRepository } from "../base";
import { ContentStatus } from "@/common";

export interface ArticleSearchParams {
  query?: string;
  category?: string;
  tag?: string;
  status?: ContentStatus;
  includeUnpublished?: boolean;
  page: number;
  limit: number;
  sort?: "newest" | "oldest";
}

export interface ArticleListRow {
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

@Injectable()
export class ArticleRepository extends TypeOrmBaseRepository<Article> {
  constructor(
    @InjectRepository(Article)
    private readonly repo: Repository<Article>,
  ) {
    super(repo);
  }

  /**
   * Lists articles with optional filters. When neither `status` nor
   * `includeUnpublished` is set, only published, live articles are returned
   * (public listing). Admin calls pass `includeUnpublished` to include all
   * statuses.
   */
  async search(
    params: ArticleSearchParams,
  ): Promise<{ items: ArticleListRow[]; total: number }> {
    const qb = this.repo
      .createQueryBuilder("article")
      .where("article.deleted_at IS NULL");

    if (params.status) {
      qb.andWhere("article.status = :status", { status: params.status });
    } else if (!params.includeUnpublished) {
      qb.andWhere("article.status = :status", {
        status: ContentStatus.PUBLISHED,
      });
      qb.andWhere(
        "(article.published_at IS NULL OR article.published_at <= NOW())",
      );
    }

    if (params.query) {
      qb.andWhere(
        "(article.title ILIKE :q OR article.excerpt ILIKE :q OR article.content ILIKE :q OR article.category ILIKE :q)",
        { q: `%${params.query}%` },
      );
    }
    if (params.category) {
      qb.andWhere("article.category = :category", {
        category: params.category,
      });
    }
    if (params.tag) {
      qb.andWhere("article.tags ILIKE :tag", { tag: `%${params.tag}%` });
    }

    const total = await qb.clone().getCount();

    qb.orderBy(
      params.sort === "oldest"
        ? "article.published_at"
        : "article.published_at",
      params.sort === "oldest" ? "ASC" : "DESC",
    ).addOrderBy("article.created_at", "DESC");

    const rows = await qb
      .select([
        "article.id AS id",
        "article.title AS title",
        "article.slug AS slug",
        "article.excerpt AS excerpt",
        "article.content AS content",
        'article.cover_image AS "coverImage"',
        "article.category AS category",
        "article.tags AS tags",
        "article.status AS status",
        'article.author_id AS "authorId"',
        'article.published_at AS "publishedAt"',
        'article.created_at AS "createdAt"',
        'article.updated_at AS "updatedAt"',
      ])
      .offset((params.page - 1) * params.limit)
      .limit(params.limit)
      .getRawMany();

    return { items: rows.map(row => this.mapRow(row)), total };
  }

  async findBySlug(slug: string): Promise<Article | null> {
    return this.repo.findOne({
      where: { slug },
    });
  }

  async findBySlugExcluding(
    slug: string,
    excludeId: string,
  ): Promise<Article | null> {
    return this.repo
      .createQueryBuilder("article")
      .where("article.slug = :slug", { slug })
      .andWhere("article.id != :excludeId", { excludeId })
      .andWhere("article.deleted_at IS NULL")
      .getOne();
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.repo.softDelete({ id });
    return (result.affected || 0) > 0;
  }

  toData(row: ArticleListRow): ArticleData {
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt,
      content: row.content,
      coverImage: row.coverImage,
      category: row.category,
      tags: row.tags,
      status: row.status,
      authorId: row.authorId,
      publishedAt: row.publishedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  toDomain(entity: Article): DomainArticle {
    return DomainArticle.fromPersistence({
      id: entity.id,
      title: entity.title,
      slug: entity.slug,
      excerpt: entity.excerpt,
      content: entity.content,
      cover_image: entity.cover_image,
      category: entity.category,
      tags: entity.tags,
      status: entity.status,
      author_id: entity.author_id,
      published_at: entity.published_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }

  async save(domain: DomainArticle): Promise<DomainArticle> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("DomainArticle not found");
    Object.assign(entity, {
      title: props.title,
      slug: props.slug,
      excerpt: props.excerpt,
      content: props.content,
      cover_image: props.cover_image,
      category: props.category,
      tags: props.tags,
      status: props.status,
      author_id: props.author_id,
      published_at: props.published_at,
    });
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  private mapRow(row: any): ArticleListRow {
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt ?? undefined,
      content: row.content,
      coverImage: row.coverImage ?? undefined,
      category: row.category ?? undefined,
      tags: row.tags
        ? String(row.tags)
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [],
      status: row.status,
      authorId: row.authorId ?? undefined,
      publishedAt: row.publishedAt ? new Date(row.publishedAt) : undefined,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt),
    };
  }
}
