import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CommunityPostEntity } from "./community-post.entity";
import { CommunityPost as DomainPost } from "@/domain/community/entities/community-post.entity";
import {
  CommunityPostData,
  AuthorSummary,
} from "@/domain/community/interface/community.interface";
import { TypeOrmBaseRepository } from "../base";
import { CommunityPostStatus } from "@/common";

export interface CommunityPostRow {
  id: string;
  community_id: string;
  author_id: string;
  content: string;
  media_urls?: string[];
  is_member_post: boolean;
  status: string;
  like_count: number;
  comment_count: number;
  created_at: Date;
  updated_at: Date;
  is_liked?: boolean;
  author_name?: string;
  author_email?: string;
  author_avatar?: string;
  author_company?: string;
  author_first_name?: string;
  author_last_name?: string;
  author_talent_avatar?: string;
  author_logo?: string;
  community_name?: string;
}

@Injectable()
export class CommunityPostRepository extends TypeOrmBaseRepository<CommunityPostEntity> {
  constructor(
    @InjectRepository(CommunityPostEntity)
    private readonly repo: Repository<CommunityPostEntity>,
  ) {
    super(repo);
  }

  async createFromDomain(domain: DomainPost): Promise<DomainPost> {
    const props = domain.snapshot();
    const entity = await this.create({
      community_id: props.community_id,
      author_id: props.author_id,
      content: props.content,
      media_urls: props.media_urls,
      is_member_post: props.is_member_post,
      status: props.status,
      like_count: props.like_count,
      comment_count: props.comment_count,
    });
    return this.toDomain(entity);
  }

  async findByIdDomain(id: string): Promise<DomainPost | null> {
    const entity = await this.repo.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async findPostDataById(
    postId: string,
    viewerId?: string,
  ): Promise<CommunityPostData | null> {
    const row = await this.baseListQuery(viewerId)
      .where("p.id = :postId", { postId })
      .getRawOne();
    return row ? this.toPostData(row) : null;
  }

  async saveDomain(domain: DomainPost): Promise<DomainPost> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Community post not found");
    Object.assign(entity, {
      content: props.content,
      media_urls: props.media_urls,
      is_member_post: props.is_member_post,
      status: props.status,
    });
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async setStatus(id: string, status: CommunityPostStatus): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(CommunityPostEntity)
      .set({ status })
      .where("id = :id", { id })
      .execute();
  }

  async softDeleteById(id: string): Promise<boolean> {
    const result = await this.repo.softDelete({ id });
    return (result.affected || 0) > 0;
  }

  async incrementCounter(
    postId: string,
    field: "like_count" | "comment_count",
    delta: number,
  ): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(CommunityPostEntity)
      .set({ [field]: () => `${field} + ${delta}` })
      .where("id = :postId", { postId })
      .execute();
  }

  async listByCommunity(
    communityId: string,
    page: number,
    limit: number,
    viewerId?: string,
    authorId?: string,
  ): Promise<{ posts: CommunityPostData[]; total: number }> {
    const qb = this.baseListQuery(viewerId).where(
      "p.community_id = :communityId",
      { communityId },
    );
    qb.andWhere("p.status = :status", {
      status: CommunityPostStatus.PUBLISHED,
    });

    if (authorId) {
      qb.andWhere("p.author_id = :authorId", { authorId });
    }

    return this.executePaged(qb, page, limit);
  }

  async listByCommunityIds(
    communityIds: string[],
    page: number,
    limit: number,
    viewerId?: string,
  ): Promise<{ posts: CommunityPostData[]; total: number }> {
    if (communityIds.length === 0) {
      return { posts: [], total: 0 };
    }
    const qb = this.baseListQuery(viewerId).where(
      "p.community_id IN (:...communityIds)",
      { communityIds },
    );
    qb.andWhere("p.status = :status", {
      status: CommunityPostStatus.PUBLISHED,
    });

    return this.executePaged(qb, page, limit);
  }

  async listTrending(
    page: number,
    limit: number,
    viewerId?: string,
  ): Promise<{ posts: CommunityPostData[]; total: number }> {
    const qb = this.baseListQuery(viewerId).where("p.status = :status", {
      status: CommunityPostStatus.PUBLISHED,
    });
    qb.andWhere("p.created_at >= NOW() - INTERVAL '7 days'")
      .orderBy("(p.like_count + p.comment_count)", "DESC")
      .addOrderBy("p.created_at", "DESC");

    return this.executePaged(qb, page, limit);
  }

  private baseListQuery(viewerId?: string) {
    const qb = this.repo
      .createQueryBuilder("p")
      .innerJoin("communities", "c", "c.id = p.community_id")
      .leftJoin("users", "u", "u.id = p.author_id")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .select("p.id", "id")
      .addSelect("p.community_id", "community_id")
      .addSelect("p.author_id", "author_id")
      .addSelect("p.content", "content")
      .addSelect("p.media_urls", "media_urls")
      .addSelect("p.is_member_post", "is_member_post")
      .addSelect("p.status", "status")
      .addSelect("p.like_count", "like_count")
      .addSelect("p.comment_count", "comment_count")
      .addSelect("p.created_at", "created_at")
      .addSelect("p.updated_at", "updated_at")
      .addSelect("c.name", "community_name")
      .addSelect("u.email", "author_email")
      .addSelect("u.avatar_url", "author_avatar")
      .addSelect("cp.company_name", "author_company")
      .addSelect("tp.first_name", "author_first_name")
      .addSelect("tp.last_name", "author_last_name")
      .addSelect("tp.avatar_url", "author_talent_avatar")
      .addSelect("cp.logo_url", "author_logo");

    if (viewerId) {
      qb.leftJoin(
        "community_post_likes",
        "pl",
        "pl.post_id = p.id AND pl.user_id = :viewerId",
        { viewerId },
      ).addSelect(
        "CASE WHEN pl.id IS NOT NULL THEN true ELSE false END",
        "is_liked",
      );
    } else {
      qb.addSelect("false", "is_liked");
    }

    return qb;
  }

  private async executePaged(
    qb: ReturnType<CommunityPostRepository["baseListQuery"]>,
    page: number,
    limit: number,
  ): Promise<{ posts: CommunityPostData[]; total: number }> {
    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("p.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return { posts: rows.map(row => this.toPostData(row)), total };
  }

  toPostData(row: CommunityPostRow): CommunityPostData {
    return {
      id: row.id,
      communityId: row.community_id,
      authorId: row.author_id,
      content: row.content,
      mediaUrls: Array.isArray(row.media_urls)
        ? row.media_urls
        : row.media_urls
          ? String(row.media_urls)
              .split(",")
              .map((s: string) => s.trim())
              .filter(Boolean)
          : [],
      isMemberPost: row.is_member_post,
      status: row.status as CommunityPostData["status"],
      likeCount: Number(row.like_count) || 0,
      commentCount: Number(row.comment_count) || 0,
      isLikedByUser: row.is_liked,
      communityName: row.community_name,
      author: this.buildAuthor(row),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  private buildAuthor(row: CommunityPostRow): AuthorSummary | undefined {
    const name =
      row.author_company ||
      `${row.author_first_name ?? ""} ${row.author_last_name ?? ""}`.trim();
    return {
      userId: row.author_id,
      name: name || row.author_email || "Unknown",
      email: row.author_email,
      avatarUrl: row.author_company
        ? (row.author_logo ?? row.author_avatar)
        : (row.author_talent_avatar ?? row.author_avatar),
    };
  }

  toDomain(entity: CommunityPostEntity): DomainPost {
    return DomainPost.fromPersistence({
      id: entity.id,
      community_id: entity.community_id,
      author_id: entity.author_id,
      content: entity.content,
      media_urls: entity.media_urls,
      is_member_post: entity.is_member_post,
      status: entity.status,
      like_count: entity.like_count,
      comment_count: entity.comment_count,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
