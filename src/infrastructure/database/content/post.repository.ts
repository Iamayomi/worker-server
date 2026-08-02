import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PostEntity } from "./post.entity";
import { Post } from "@/domain/content/entities/post.entity";
import { PostData } from "@/domain/content/interface/post.interface";
import { TypeOrmBaseRepository } from "../base";
import { PostStatus } from "@/common";

export interface PostSearchParams {
  query?: string;
  category?: string;
  tag?: string;
  status?: PostStatus;
  includeUnpublished?: boolean;
  page: number;
  limit: number;
  sort?: "newest" | "oldest";
}

export interface PostListRow {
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

@Injectable()
export class PostRepository extends TypeOrmBaseRepository<PostEntity> {
  constructor(
    @InjectRepository(PostEntity)
    private readonly repo: Repository<PostEntity>,
  ) {
    super(repo);
  }

  /**
   * Lists posts with optional filters. When neither `status` nor
   * `includeUnpublished` is set, only published, live posts are returned
   * (public listing). Admin calls pass `includeUnpublished` to include all
   * statuses.
   */
  async search(
    params: PostSearchParams,
  ): Promise<{ items: PostListRow[]; total: number }> {
    const qb = this.repo
      .createQueryBuilder("post")
      .where("post.deleted_at IS NULL");

    if (params.status) {
      qb.andWhere("post.status = :status", { status: params.status });
    } else if (!params.includeUnpublished) {
      qb.andWhere("post.status = :status", { status: PostStatus.PUBLISHED });
      qb.andWhere(
        "(post.published_at IS NULL OR post.published_at <= NOW())",
      );
    }

    if (params.query) {
      qb.andWhere(
        "(post.title ILIKE :q OR post.excerpt ILIKE :q OR post.content ILIKE :q OR post.category ILIKE :q)",
        { q: `%${params.query}%` },
      );
    }
    if (params.category) {
      qb.andWhere("post.category = :category", {
        category: params.category,
      });
    }
    if (params.tag) {
      qb.andWhere("post.tags ILIKE :tag", { tag: `%${params.tag}%` });
    }

    const total = await qb.clone().getCount();

    qb.orderBy(
      params.sort === "oldest" ? "post.published_at" : "post.published_at",
      params.sort === "oldest" ? "ASC" : "DESC",
    ).addOrderBy("post.created_at", "DESC");

    const rows = await qb
      .select([
        "post.id AS id",
        "post.title AS title",
        "post.slug AS slug",
        "post.excerpt AS excerpt",
        "post.content AS content",
        'post.cover_image AS "coverImage"',
        "post.category AS category",
        "post.tags AS tags",
        "post.status AS status",
        'post.author_id AS "authorId"',
        'post.published_at AS "publishedAt"',
        'post.created_at AS "createdAt"',
        'post.updated_at AS "updatedAt"',
      ])
      .offset((params.page - 1) * params.limit)
      .limit(params.limit)
      .getRawMany();

    return { items: rows.map(row => this.mapRow(row)), total };
  }

  async findBySlug(slug: string): Promise<PostEntity | null> {
    return this.repo.findOne({
      where: { slug },
    });
  }

  async findBySlugExcluding(
    slug: string,
    excludeId: string,
  ): Promise<PostEntity | null> {
    return this.repo
      .createQueryBuilder("post")
      .where("post.slug = :slug", { slug })
      .andWhere("post.id != :excludeId", { excludeId })
      .andWhere("post.deleted_at IS NULL")
      .getOne();
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.repo.softDelete({ id });
    return (result.affected || 0) > 0;
  }

  toData(row: PostListRow): PostData {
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

  toDomain(entity: PostEntity): Post {
    return Post.fromPersistence({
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

  async save(domain: Post): Promise<Post> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Post not found");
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

  private mapRow(row: any): PostListRow {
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
