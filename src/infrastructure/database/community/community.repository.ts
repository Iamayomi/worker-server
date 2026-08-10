import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CommunityEntity } from "./community.entity";
import { Community as DomainCommunity } from "@/domain/community/entities/community.entity";
import { CommunityData } from "@/domain/community/interface/community.interface";
import { TypeOrmBaseRepository } from "../base";
import { CommunityStatus } from "@/common";

export interface CommunityRow {
  id: string;
  name: string;
  description?: string;
  cover_image?: string;
  visibility: string;
  post_policy: string;
  status: string;
  owner_id: string;
  member_count: number;
  created_at: Date;
  updated_at: Date;
  is_member?: boolean;
  member_role?: string | null;
}

@Injectable()
export class CommunityRepository extends TypeOrmBaseRepository<CommunityEntity> {
  constructor(
    @InjectRepository(CommunityEntity)
    private readonly repo: Repository<CommunityEntity>,
  ) {
    super(repo);
  }

  async createFromDomain(domain: DomainCommunity): Promise<DomainCommunity> {
    const props = domain.snapshotProps();
    const entity = await this.create({
      name: props.name,
      description: props.description,
      cover_image: props.cover_image,
      visibility: props.visibility,
      post_policy: props.post_policy,
      status: props.status,
      owner_id: props.owner_id,
      member_count: props.member_count,
    });
    return this.toDomain(entity);
  }

  async findByIdDomain(id: string): Promise<DomainCommunity | null> {
    const entity = await this.repo.findOne({
      where: { id },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByName(name: string): Promise<DomainCommunity | null> {
    const entity = await this.repo.findOne({
      where: { name },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async saveDomain(domain: DomainCommunity): Promise<DomainCommunity> {
    const props = domain.snapshotProps();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Community not found");
    Object.assign(entity, {
      name: props.name,
      description: props.description,
      cover_image: props.cover_image,
      visibility: props.visibility,
      post_policy: props.post_policy,
      status: props.status,
      owner_id: props.owner_id,
      member_count: props.member_count,
    });
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async incrementMemberCount(
    communityId: string,
    delta: number,
  ): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(CommunityEntity)
      .set({ member_count: () => `member_count + ${delta}` })
      .where("id = :communityId", { communityId })
      .execute();
  }

  async listPublic(
    page: number,
    limit: number,
    search?: string,
    viewerId?: string,
  ): Promise<{ communities: CommunityData[]; total: number }> {
    const qb = this.repo
      .createQueryBuilder("c")
      .leftJoin(
        "community_members",
        "cm",
        "cm.community_id = c.id AND cm.user_id = :viewerId AND cm.status = 'active'",
        { viewerId: viewerId ?? null },
      )
      .where("c.status = :status", { status: CommunityStatus.ACTIVE })
      .andWhere("c.visibility = 'public'");

    if (search) {
      qb.andWhere("c.name ILIKE :search", { search: `%${search}%` });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .select([
        "c.id AS id",
        "c.name AS name",
        "c.description AS description",
        'c.cover_image AS "cover_image"',
        "c.visibility AS visibility",
        'c.post_policy AS "post_policy"',
        "c.status AS status",
        'c.owner_id AS "owner_id"',
        'c.member_count AS "member_count"',
        'c.created_at AS "created_at"',
        'c.updated_at AS "updated_at"',
        "CASE WHEN cm.id IS NOT NULL THEN true ELSE false END AS is_member",
        "cm.role AS member_role",
      ])
      .orderBy("c.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      communities: rows.map(row => this.toCommunityData(row)),
      total,
    };
  }

  async listMyJoined(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ communities: CommunityData[]; total: number }> {
    const qb = this.repo
      .createQueryBuilder("c")
      .innerJoin(
        "community_members",
        "cm",
        "cm.community_id = c.id AND cm.user_id = :userId AND cm.status = 'active'",
        { userId },
      )
      .where("c.status = :status", { status: CommunityStatus.ACTIVE });

    const total = await qb.clone().getCount();
    const rows = await qb
      .select([
        "c.id AS id",
        "c.name AS name",
        "c.description AS description",
        'c.cover_image AS "cover_image"',
        "c.visibility AS visibility",
        'c.post_policy AS "post_policy"',
        "c.status AS status",
        'c.owner_id AS "owner_id"',
        'c.member_count AS "member_count"',
        'c.created_at AS "created_at"',
        'c.updated_at AS "updated_at"',
        "true AS is_member",
        "cm.role AS member_role",
      ])
      .orderBy("cm.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      communities: rows.map(row => this.toCommunityData(row)),
      total,
    };
  }

  async listAllAdmin(
    page: number,
    limit: number,
    search?: string,
    status?: CommunityStatus,
  ): Promise<{ communities: CommunityData[]; total: number }> {
    const qb = this.repo.createQueryBuilder("c");

    if (search) {
      qb.andWhere("c.name ILIKE :search", { search: `%${search}%` });
    }
    if (status) {
      qb.andWhere("c.status = :status", { status });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .select([
        "c.id AS id",
        "c.name AS name",
        "c.description AS description",
        'c.cover_image AS "cover_image"',
        "c.visibility AS visibility",
        'c.post_policy AS "post_policy"',
        "c.status AS status",
        'c.owner_id AS "owner_id"',
        'c.member_count AS "member_count"',
        'c.created_at AS "created_at"',
        'c.updated_at AS "updated_at"',
      ])
      .orderBy("c.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      communities: rows.map(row => this.toCommunityData(row)),
      total,
    };
  }

  toCommunityData(row: CommunityRow): CommunityData {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      coverImage: row.cover_image,
      visibility: row.visibility as CommunityData["visibility"],
      postPolicy: row.post_policy as CommunityData["postPolicy"],
      status: row.status as CommunityData["status"],
      ownerId: row.owner_id,
      memberCount: Number(row.member_count) || 0,
      isMember: row.is_member,
      role: (row.member_role as CommunityData["role"]) ?? undefined,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  toDomain(entity: CommunityEntity): DomainCommunity {
    return DomainCommunity.fromPersistence({
      id: entity.id,
      name: entity.name,
      description: entity.description,
      cover_image: entity.cover_image,
      visibility: entity.visibility,
      post_policy: entity.post_policy,
      status: entity.status,
      owner_id: entity.owner_id,
      member_count: entity.member_count,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
