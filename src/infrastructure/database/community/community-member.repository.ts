import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CommunityMemberEntity } from "./community-member.entity";
import { CommunityMember as DomainMember } from "@/domain/community/entities/community-member.entity";
import { CommunityMemberData } from "@/domain/community/interface/community.interface";
import { TypeOrmBaseRepository } from "../base";
import { CommunityRole, CommunityMemberStatus } from "@/common";

@Injectable()
export class CommunityMemberRepository extends TypeOrmBaseRepository<CommunityMemberEntity> {
  constructor(
    @InjectRepository(CommunityMemberEntity)
    private readonly repo: Repository<CommunityMemberEntity>,
  ) {
    super(repo);
  }

  async createFromDomain(domain: DomainMember): Promise<DomainMember> {
    const props = domain.snapshot();
    const entity = await this.create({
      community_id: props.community_id,
      user_id: props.user_id,
      role: props.role,
      status: props.status,
    });
    return this.toDomain(entity);
  }

  async findByIdDomain(id: string): Promise<DomainMember | null> {
    const entity = await this.repo.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async findByCommunityAndUser(
    communityId: string,
    userId: string,
  ): Promise<DomainMember | null> {
    const entity = await this.repo.findOne({
      where: { community_id: communityId, user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async isActiveMember(communityId: string, userId: string): Promise<boolean> {
    const count = await this.repo.countBy({
      community_id: communityId,
      user_id: userId,
      status: CommunityMemberStatus.ACTIVE,
    });
    return count > 0;
  }

  async countMembers(communityId: string): Promise<number> {
    return this.repo.countBy({
      community_id: communityId,
      status: CommunityMemberStatus.ACTIVE,
    });
  }

  async saveDomain(domain: DomainMember): Promise<DomainMember> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Member not found");
    Object.assign(entity, {
      role: props.role,
      status: props.status,
    });
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async removeByCommunityAndUser(
    communityId: string,
    userId: string,
  ): Promise<boolean> {
    const result = await this.repo.delete({
      community_id: communityId,
      user_id: userId,
    });
    return (result.affected || 0) > 0;
  }

  async removeByCommunityId(communityId: string): Promise<boolean> {
    const result = await this.repo.delete({ community_id: communityId });
    return (result.affected || 0) > 0;
  }

  async setStatus(
    communityId: string,
    userId: string,
    status: CommunityMemberStatus,
  ): Promise<void> {
    await this.repo
      .createQueryBuilder()
      .update(CommunityMemberEntity)
      .set({ status })
      .where("community_id = :communityId", { communityId })
      .andWhere("user_id = :userId", { userId })
      .execute();
  }

  async listMembers(
    communityId: string,
    page: number,
    limit: number,
    role?: CommunityRole,
  ): Promise<{ members: CommunityMemberData[]; total: number }> {
    const qb = this.repo
      .createQueryBuilder("m")
      .innerJoin("users", "u", "u.id = m.user_id")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .select("m.id", "id")
      .addSelect("m.community_id", "communityId")
      .addSelect("m.user_id", "userId")
      .addSelect("m.role", "role")
      .addSelect("m.status", "status")
      .addSelect("m.created_at", "joinedAt")
      .addSelect("u.email", "email")
      .addSelect("u.avatar_url", "avatarUrl")
      .addSelect("cp.company_name", "companyName")
      .addSelect("tp.first_name", "firstName")
      .addSelect("tp.last_name", "lastName")
      .addSelect("tp.avatar_url", "talentAvatarUrl")
      .addSelect("cp.logo_url", "logoUrl")
      .where("m.community_id = :communityId", { communityId });

    if (role) {
      qb.andWhere("m.role = :role", { role });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("m.created_at", "ASC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      members: rows.map(row => this.toMemberData(row)),
      total,
    };
  }

  async listCommunityIdsForUser(userId: string): Promise<string[]> {
    const rows = await this.repo
      .createQueryBuilder("m")
      .select("m.community_id", "communityId")
      .where("m.user_id = :userId", { userId })
      .andWhere("m.status = :status", { status: CommunityMemberStatus.ACTIVE })
      .getRawMany();
    return rows.map(row => row.communityId);
  }

  async listActiveMemberUserIds(communityId: string): Promise<string[]> {
    const rows = await this.repo
      .createQueryBuilder("m")
      .select("m.user_id", "userId")
      .where("m.community_id = :communityId", { communityId })
      .andWhere("m.status = :status", { status: CommunityMemberStatus.ACTIVE })
      .getRawMany();
    return rows.map(row => row.userId);
  }

  async listAdminsAndModerators(
    communityId: string,
  ): Promise<CommunityMemberData[]> {
    const rows = await this.repo
      .createQueryBuilder("m")
      .innerJoin("users", "u", "u.id = m.user_id")
      .select("m.id", "id")
      .addSelect("m.community_id", "communityId")
      .addSelect("m.user_id", "userId")
      .addSelect("m.role", "role")
      .addSelect("m.status", "status")
      .addSelect("m.created_at", "joinedAt")
      .addSelect("u.email", "email")
      .addSelect("u.avatar_url", "avatarUrl")
      .where("m.community_id = :communityId", { communityId })
      .andWhere("m.status = :status", { status: CommunityMemberStatus.ACTIVE })
      .andWhere("m.role IN (:...roles)", {
        roles: [CommunityRole.ADMIN, CommunityRole.MODERATOR],
      })
      .getRawMany();
    return rows.map(row => this.toMemberData(row));
  }

  toMemberData(row: Record<string, any>): CommunityMemberData {
    const name =
      row.companyName || `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim();
    return {
      id: row.id,
      communityId: row.communityId,
      userId: row.userId,
      role: row.role,
      status: row.status,
      name: name || row.email || undefined,
      email: row.email,
      avatarUrl: row.companyName
        ? (row.logoUrl ?? row.avatarUrl)
        : (row.talentAvatarUrl ?? row.avatarUrl),
      joinedAt: new Date(row.joinedAt),
    };
  }

  toDomain(entity: CommunityMemberEntity): DomainMember {
    return DomainMember.fromPersistence({
      id: entity.id,
      community_id: entity.community_id,
      user_id: entity.user_id,
      role: entity.role,
      status: entity.status,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
