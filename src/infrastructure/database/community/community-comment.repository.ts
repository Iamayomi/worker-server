import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CommunityCommentEntity } from "./community-comment.entity";
import { CommunityComment as DomainComment } from "@/domain/community/entities/community-comment.entity";
import {
  CommunityCommentData,
  AuthorSummary,
} from "@/domain/community/interface/community.interface";
import { TypeOrmBaseRepository } from "../base";
import { CommunityCommentStatus } from "@/common";

@Injectable()
export class CommunityCommentRepository extends TypeOrmBaseRepository<CommunityCommentEntity> {
  constructor(
    @InjectRepository(CommunityCommentEntity)
    private readonly repo: Repository<CommunityCommentEntity>,
  ) {
    super(repo);
  }

  async createFromDomain(domain: DomainComment): Promise<DomainComment> {
    const props = domain.snapshot();
    const entity = await this.create({
      post_id: props.post_id,
      author_id: props.author_id,
      content: props.content,
      status: props.status,
    });
    return this.toDomain(entity);
  }

  async findByIdDomain(id: string): Promise<DomainComment | null> {
    const entity = await this.repo.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async setStatus(id: string, status: CommunityCommentStatus): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(CommunityCommentEntity)
      .set({ status })
      .where("id = :id", { id })
      .execute();
  }

  async softDeleteById(id: string): Promise<boolean> {
    const result = await this.repo.softDelete({ id });
    return (result.affected || 0) > 0;
  }

  async countByPost(postId: string): Promise<number> {
    return this.repo.countBy({
      post_id: postId,
      status: CommunityCommentStatus.ACTIVE,
    });
  }

  async listByPost(
    postId: string,
    page: number,
    limit: number,
  ): Promise<{ comments: CommunityCommentData[]; total: number }> {
    const qb = this.repo
      .createQueryBuilder("cm")
      .leftJoin("users", "u", "u.id = cm.author_id")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .select("cm.id", "id")
      .addSelect("cm.post_id", "post_id")
      .addSelect("cm.author_id", "author_id")
      .addSelect("cm.content", "content")
      .addSelect("cm.status", "status")
      .addSelect("cm.created_at", "created_at")
      .addSelect("u.email", "author_email")
      .addSelect("u.avatar_url", "author_avatar")
      .addSelect("cp.company_name", "author_company")
      .addSelect("tp.first_name", "author_first_name")
      .addSelect("tp.last_name", "author_last_name")
      .addSelect("tp.avatar_url", "author_talent_avatar")
      .addSelect("cp.logo_url", "author_logo")
      .where("cm.post_id = :postId", { postId })
      .andWhere("cm.status = :status", {
        status: CommunityCommentStatus.ACTIVE,
      });

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("cm.created_at", "ASC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      comments: rows.map(row => this.toCommentData(row)),
      total,
    };
  }

  toCommentData(row: Record<string, any>): CommunityCommentData {
    const name =
      row.author_company ||
      `${row.author_first_name ?? ""} ${row.author_last_name ?? ""}`.trim();
    const author: AuthorSummary = {
      userId: row.author_id,
      name: name || row.author_email || "Unknown",
      email: row.author_email,
      avatarUrl: row.author_company
        ? (row.author_logo ?? row.author_avatar)
        : (row.author_talent_avatar ?? row.author_avatar),
    };
    return {
      id: row.id,
      postId: row.post_id,
      authorId: row.author_id,
      content: row.content,
      status: row.status,
      author,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.created_at),
    };
  }

  toDomain(entity: CommunityCommentEntity): DomainComment {
    return DomainComment.fromPersistence({
      id: entity.id,
      post_id: entity.post_id,
      author_id: entity.author_id,
      content: entity.content,
      status: entity.status,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
