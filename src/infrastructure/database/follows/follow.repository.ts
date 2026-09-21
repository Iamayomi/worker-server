import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserFollow } from "./follow.entity";
import { Follow as DomainFollow } from "@/domain/follows/entities/follow.entity";
import {
  FollowUserData,
  SuggestedUserData,
} from "@/domain/follows/interface/follows.interface";
import {
  Collections,
  ProfileVisibility,
  UserStatus,
  VerificationStatus,
} from "@/common";
import { TypeOrmBaseRepository } from "../base";

export interface SuggestUsersParams {
  userId: string;
  myCountry: string | null;
  mySkills: string[];
  myIndustry: string | null;
  myCompanies: string[];
  search: string | null;
  page: number;
  limit: number;
}

@Injectable()
export class FollowRepository extends TypeOrmBaseRepository<UserFollow> {
  constructor(
    @InjectRepository(UserFollow)
    private readonly followRepository: Repository<UserFollow>,
  ) {
    super(followRepository);
  }

  async findByFollowerAndFollowed(
    followerId: string,
    followedId: string,
  ): Promise<DomainFollow | null> {
    const entity = await this.followRepository.findOne({
      where: { follower_id: followerId, followed_id: followedId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async existsFollow(followerId: string, followedId: string): Promise<boolean> {
    const count = await this.followRepository.countBy({
      follower_id: followerId,
      followed_id: followedId,
    });
    return count > 0;
  }

  async countFollowers(userId: string): Promise<number> {
    return this.followRepository.countBy({ followed_id: userId });
  }

  async countFollowing(userId: string): Promise<number> {
    return this.followRepository.countBy({ follower_id: userId });
  }

  async createFromDomain(follow: DomainFollow): Promise<DomainFollow> {
    const created = await this.create(follow.snapshot());
    const entity = await this.followRepository.save(created);
    return this.toDomain(entity);
  }

  async removeDomain(follow: DomainFollow): Promise<void> {
    const props = follow.snapshot();
    if (props.id) {
      await this.followRepository.softDelete({ id: props.id });
    }
  }

  async findDisplayName(userId: string): Promise<string | null> {
    const row = await this.followRepository.manager
      .createQueryBuilder()
      .select("u.email", "email")
      .from("users", "u")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .addSelect("cp.company_name", "companyName")
      .addSelect("tp.first_name", "firstName")
      .addSelect("tp.last_name", "lastName")
      .where("u.id = :userId", { userId })
      .getRawOne();

    if (!row) return null;
    const name =
      row.companyName || `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim();
    return name || row.email || null;
  }

  async listFollowing(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ follows: FollowUserData[]; total: number }> {
    const qb = this.followRepository
      .createQueryBuilder("f")
      .innerJoin("users", "u", "u.id = f.followed_id")
      .select("f.id", "id")
      .addSelect("f.followed_id", "userId")
      .addSelect("u.email", "email")
      .addSelect("u.account_type", "accountType")
      .addSelect("u.avatar_url", "avatarUrl")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .addSelect("cp.company_name", "companyName")
      .addSelect("tp.first_name", "firstName")
      .addSelect("tp.last_name", "lastName")
      .addSelect("tp.avatar_url", "talentAvatarUrl")
      .addSelect("cp.logo_url", "logoUrl")
      .addSelect("COALESCE(tp.id, cp.id)", "profileId")
      .where("f.follower_id = :userId", { userId });

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("f.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      follows: (rows as FollowUserData[]).map(row =>
        this.toFollowUserData(row),
      ),
      total,
    };
  }

  async listFollowers(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ follows: FollowUserData[]; total: number }> {
    const qb = this.followRepository
      .createQueryBuilder("f")
      .innerJoin("users", "u", "u.id = f.follower_id")
      .select("f.id", "id")
      .addSelect("f.follower_id", "userId")
      .addSelect("u.email", "email")
      .addSelect("u.account_type", "accountType")
      .addSelect("u.avatar_url", "avatarUrl")
      .leftJoin("client_profiles", "cp", "cp.user_id = u.id")
      .leftJoin("talent_profiles", "tp", "tp.user_id = u.id")
      .addSelect("cp.company_name", "companyName")
      .addSelect("tp.first_name", "firstName")
      .addSelect("tp.last_name", "lastName")
      .addSelect("tp.avatar_url", "talentAvatarUrl")
      .addSelect("cp.logo_url", "logoUrl")
      .addSelect("COALESCE(tp.id, cp.id)", "profileId")
      .where("f.followed_id = :userId", { userId });

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("f.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      follows: (rows as FollowUserData[]).map(row =>
        this.toFollowUserData(row),
      ),
      total,
    };
  }

  /**
   * "People you may know" recommendations. Candidate scoring happens entirely
   * in SQL so ordering and pagination stay in the database:
   * mutual connections (36), shared work experience (20), same country (15),
   * shared skills (24), same industry (15) and an activity/verification bonus
   * (5). Self, already-followed and blocked users are excluded.
   */
  async suggestUsers(
    params: SuggestUsersParams,
  ): Promise<{ suggestions: SuggestedUserData[]; total: number }> {
    const base = this.buildSuggestionBase(params.search);

    const countParams = {
      userId: params.userId,
      activeStatus: UserStatus.ACTIVE,
      publicVisibility: ProfileVisibility.PUBLIC,
    };
    const dataParams = {
      ...countParams,
      myCountry: params.myCountry,
      mySkills: params.mySkills,
      myIndustry: params.myIndustry,
      myCompanies: params.myCompanies,
      verifiedStatus: VerificationStatus.VERIFIED,
    };

    const mutualConnections = `
      (
        SELECT COUNT(*) FROM user_follows mf
        WHERE mf.follower_id = u.id
          AND mf.deleted_at IS NULL
          AND mf.followed_id IN (
            SELECT vf.followed_id FROM user_follows vf
            WHERE vf.follower_id = :userId AND vf.deleted_at IS NULL
          )
      )`;

    const sameCountry = `
      CASE
        WHEN CAST(:myCountry AS text) IS NOT NULL
          AND COALESCE(tp.country, cp.country) = CAST(:myCountry AS text)
        THEN 15 ELSE 0
      END`;

    const sharedSkillCount = `
      CASE
        WHEN cardinality(CAST(:mySkills AS text[])) > 0 AND tp.skills IS NOT NULL
        THEN (
          SELECT COUNT(*) FROM unnest(tp.skills) AS sk(skill)
          WHERE sk.skill ILIKE ANY(CAST(:mySkills AS text[]))
        )
        ELSE 0
      END`;

    const sameIndustry = `
      CASE
        WHEN CAST(:myIndustry AS text) IS NOT NULL
          AND cp.industry = CAST(:myIndustry AS text)
        THEN 15 ELSE 0
      END`;

    const sharedCompany = `
      CASE
        WHEN cardinality(CAST(:myCompanies AS text[])) > 0
          AND EXISTS (
            SELECT 1 FROM work_experiences cwe
            JOIN talent_profiles ctp ON ctp.id = cwe.talent_profile_id
            WHERE ctp.user_id = u.id
              AND cwe.deleted_at IS NULL
              AND cwe.company_name = ANY(CAST(:myCompanies AS text[]))
          )
        THEN 20 ELSE 0
      END`;

    const activityBonus = `
      CASE
        WHEN tp.open_to_work = true OR cp.verification_status = :verifiedStatus
        THEN 5 ELSE 0
      END`;

    const score = `(
      LEAST(${mutualConnections} * 12, 36)
      + ${sameCountry}
      + LEAST(${sharedSkillCount} * 6, 24)
      + ${sameIndustry}
      + ${sharedCompany}
      + ${activityBonus}
    )`;

    // Count and page queries are independent — run them in parallel.
    const [countRow, rows] = await Promise.all([
      base
        .clone()
        .select("COUNT(*)", "count")
        .setParameters(countParams)
        .getRawOne<{
          count: string;
        }>(),
      base
        .clone()
        .select("u.id", "userId")
        .addSelect("u.email", "email")
        .addSelect("u.account_type", "accountType")
        .addSelect("u.avatar_url", "avatarUrl")
        .addSelect("cp.company_name", "companyName")
        .addSelect("tp.first_name", "firstName")
        .addSelect("tp.last_name", "lastName")
        .addSelect("tp.avatar_url", "talentAvatarUrl")
        .addSelect("cp.logo_url", "logoUrl")
        .addSelect("COALESCE(tp.id, cp.id)", "profileId")
        .addSelect("tp.professional_title", "professionalTitle")
        .addSelect("cp.industry", "industry")
        .addSelect("COALESCE(tp.country, cp.country)", "country")
        .addSelect(mutualConnections, "mutualConnections")
        .addSelect(sharedSkillCount, "sharedSkillCount")
        .addSelect(sameCountry, "sameCountry")
        .addSelect(sameIndustry, "sameIndustry")
        .addSelect(sharedCompany, "sharedCompany")
        .addSelect(score, "score")
        .setParameters(dataParams)
        .orderBy("score", "DESC")
        .addOrderBy("u.created_at", "DESC")
        .offset((params.page - 1) * params.limit)
        .limit(params.limit)
        .getRawMany(),
    ]);

    return {
      suggestions: (rows as Record<string, any>[]).map(row =>
        this.toSuggestedUserData(row),
      ),
      total: Number(countRow?.count ?? 0),
    };
  }

  private buildSuggestionBase(search?: string | null) {
    const base = this.followRepository.manager
      .createQueryBuilder()
      .from(Collections.USERS, "u")
      .leftJoin(
        "talent_profiles",
        "tp",
        "tp.user_id = u.id AND tp.deleted_at IS NULL",
      )
      .leftJoin(
        "client_profiles",
        "cp",
        "cp.user_id = u.id AND cp.deleted_at IS NULL",
      )
      .where("u.deleted_at IS NULL")
      .andWhere("u.status = :activeStatus")
      .andWhere("u.id <> :userId")
      .andWhere("(tp.id IS NOT NULL OR cp.id IS NOT NULL)")
      .andWhere("(cp.id IS NOT NULL OR tp.visibility = :publicVisibility)")
      .andWhere(
        `NOT EXISTS (
          SELECT 1 FROM user_follows uf
          WHERE uf.follower_id = :userId
            AND uf.followed_id = u.id
            AND uf.deleted_at IS NULL
        )`,
      )
      .andWhere(
        `NOT EXISTS (
          SELECT 1 FROM user_blocks ub
          WHERE ub.deleted_at IS NULL
            AND (
              (ub.blocker_id = :userId AND ub.blocked_id = u.id)
              OR (ub.blocker_id = u.id AND ub.blocked_id = :userId)
            )
        )`,
      );
    if (search) {
      const pattern = `%${search}%`;
      base
        .andWhere(
          `(
            LOWER(u.email) LIKE LOWER(:searchPattern)
            OR LOWER(COALESCE(cp.company_name, '')) LIKE LOWER(:searchPattern)
            OR LOWER(CONCAT(COALESCE(tp.first_name, ''), ' ', COALESCE(tp.last_name, ''))) LIKE LOWER(:searchPattern)
          )`,
        )
        .setParameter("searchPattern", pattern);
    }
    return base;
  }

  private toSuggestedUserData(row: Record<string, any>): SuggestedUserData {
    const name =
      row.companyName || `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim();
    const mutualConnections = Number(row.mutualConnections ?? 0);
    const sharedSkillCount = Number(row.sharedSkillCount ?? 0);
    const sharedCompany = Number(row.sharedCompany ?? 0) > 0;
    const sameCountry = Number(row.sameCountry ?? 0) > 0;
    const sameIndustry = Number(row.sameIndustry ?? 0) > 0;

    let reason: string | undefined;
    if (mutualConnections > 0) {
      reason = `${mutualConnections} mutual connection${mutualConnections === 1 ? "" : "s"}`;
    } else if (sharedCompany) {
      reason = "Shared work experience";
    } else if (sharedSkillCount > 0) {
      reason = `${sharedSkillCount} shared skill${sharedSkillCount === 1 ? "" : "s"}`;
    } else if (sameIndustry && row.industry) {
      reason = `Works in ${row.industry}`;
    } else if (sameCountry && row.country) {
      reason = `Based in ${row.country}`;
    }

    return {
      id: row.userId,
      userId: row.userId,
      profileId: row.profileId ?? null,
      email: row.email,
      name: name || row.email,
      avatarUrl: row.companyName
        ? (row.logoUrl ?? row.avatarUrl)
        : (row.talentAvatarUrl ?? row.avatarUrl),
      accountType: row.accountType,
      score: Number(row.score ?? 0),
      mutualConnections,
      reason,
      headline: row.professionalTitle ?? row.industry ?? null,
      country: row.country ?? null,
    };
  }

  private toFollowUserData(row: Record<string, any>): FollowUserData {
    const name =
      row.companyName || `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim();
    return {
      id: row.id,
      userId: row.userId,
      profileId: row.profileId ?? null,
      email: row.email,
      name: name || row.email,
      avatarUrl: row.companyName
        ? (row.logoUrl ?? row.avatarUrl)
        : (row.talentAvatarUrl ?? row.avatarUrl),
      accountType: row.accountType,
    };
  }

  toDomain(entity: UserFollow): DomainFollow {
    return DomainFollow.fromPersistence({
      id: entity.id,
      follower_id: entity.follower_id,
      followed_id: entity.followed_id,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
