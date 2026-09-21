import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { TalentProfile } from "./talent-profile.entity";
import { TalentProfile as DomainTalentProfile } from "@/domain/talent-profile/entities/talent-profile.entity";
import { Job as DomainJob } from "@/domain/jobs/entities/job.entity";
import { TypeOrmBaseRepository } from "../base";
import { ProfileVisibility } from "@/common";
import { Collections, BadgeStatus, BadgeTier } from "@/common";
import { UserBadge } from "../user-badge/user-badge.entity";

export interface JobAlertTarget {
  userId: string;
  email: string;
}

@Injectable()
export class TalentProfileRepository extends TypeOrmBaseRepository<TalentProfile> {
  constructor(
    @InjectRepository(TalentProfile)
    private readonly talentProfileRepository: Repository<TalentProfile>,
  ) {
    super(talentProfileRepository);
  }

  toPersistence(domain: DomainTalentProfile): Partial<TalentProfile> {
    const props = domain.snapshot();
    return {
      user_id: props.user_id,
      first_name: props.first_name,
      last_name: props.last_name,
      country: props.country,
      state_of_residence: props.state_of_residence,
      gender: props.gender,
      phone: props.phone,
      professional_title: props.professional_title,
      bio: props.bio,
      years_of_experience: props.years_of_experience,
      employment_type: props.employment_type,
      work_preference: props.work_preference,
      skills: props.skills,
      resume_url: props.resume_url,
      portfolio_url: props.portfolio_url,
      linkedin_url: props.linkedin_url,
      avatar_url: props.avatar_url,
      visibility: props.visibility ?? ProfileVisibility.PUBLIC,
      salary_min: props.salary_min ?? null,
      salary_max: props.salary_max ?? null,
      salary_currency: props.salary_currency ?? "NGN",
      availability_date: props.availability_date ?? null,
      open_to_work: props.open_to_work ?? true,
      last_active_at: props.last_active_at ?? null,
    };
  }

  async findByUserId(userId: string): Promise<DomainTalentProfile | null> {
    const entity = await this.talentProfileRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByIdDomain(id: string): Promise<DomainTalentProfile | null> {
    const entity = await this.talentProfileRepository.findOne({
      where: { id },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByUserIds(userIds: string[]): Promise<DomainTalentProfile[]> {
    if (userIds.length === 0) return [];
    const entities = await this.talentProfileRepository.find({
      where: { user_id: In(userIds) },
    });
    return entities.map(entity => this.toDomain(entity));
  }

  async findByIds(ids: string[]): Promise<TalentProfile[]> {
    if (ids.length === 0) return [];
    return this.talentProfileRepository.find({
      where: { id: In(ids) },
    });
  }

  async searchByName(
    query: string,
    limit: number,
  ): Promise<DomainTalentProfile[]> {
    const { entities, raw } = await this.talentProfileRepository
      .createQueryBuilder("tp")
      .leftJoin(
        Collections.USER_BADGES,
        "ub",
        "ub.user_id = tp.user_id AND ub.status = :badgeStatus AND ub.expires_at > NOW()",
        { badgeStatus: BadgeStatus.ACTIVE },
      )
      .addSelect('ub.tier AS "badgeTier"')
      .addSelect('ub.expires_at AS "badgeExpiresAt"')
      .where("tp.first_name ILIKE :q", { q: `%${query}%` })
      .orWhere("tp.last_name ILIKE :q", { q: `%${query}%` })
      .andWhere("tp.visibility = :visibility", {
        visibility: ProfileVisibility.PUBLIC,
      })
      .orderBy("CASE WHEN ub.tier IS NOT NULL THEN 0 ELSE 1 END", "ASC")
      .addOrderBy("tp.created_at", "DESC")
      .limit(limit)
      .getRawAndEntities();

    return entities.map((entity, index) => {
      let profile = this.toDomain(entity);
      const badgeTier = raw[index]?.badgeTier as BadgeTier | undefined;
      const badgeExpiresAt = raw[index]?.badgeExpiresAt as Date | null;
      if (badgeTier) {
        profile = profile.withBadge(
          badgeTier,
          badgeExpiresAt ? new Date(badgeExpiresAt) : null,
        );
      }
      return profile;
    });
  }

  /**
   * Finds public talent profiles relevant for a job alert, returning the
   * user id and email of each match. Only public profiles with at least one
   * overlapping required skill are targeted, bounded to a safe blast size.
   */
  async findEmailsForJob(job: DomainJob): Promise<JobAlertTarget[]> {
    const props = job.snapshot();

    const qb = this.talentProfileRepository
      .createQueryBuilder("tp")
      .innerJoin("users", "u", "u.id = tp.user_id")
      .select(['tp.user_id AS "userId"', "u.email AS email"])
      .where("tp.visibility = :visibility", {
        visibility: ProfileVisibility.PUBLIC,
      })
      .andWhere("u.deleted_at IS NULL");

    if (props.skills_required?.length) {
      qb.andWhere("tp.skills && :skills", { skills: props.skills_required });
    }

    if (props.work_preference) {
      qb.andWhere("tp.work_preference = :workPreference", {
        workPreference: props.work_preference,
      });
    }

    if (props.employment_type) {
      qb.andWhere("tp.employment_type = :employmentType", {
        employmentType: props.employment_type,
      });
    }

    const rows = await qb
      .orderBy("tp.created_at", "DESC")
      .limit(500)
      .getRawMany();

    return rows.map(row => ({
      userId: row.userId ?? row.user_id,
      email: row.email,
    }));
  }

  /**
   * Rule-based SQL shortlist of public talent profiles that broadly match a
   * job: open to work, verified email, public visibility, plus optional skill,
   * work-preference, employment-type and salary-overlap predicates.
   *
   * Includes badge boost: active verified badges (Blue/Gold) get ranking priority.
   */
  async findMatchCandidates(
    job: DomainJob,
    options?: {
      excludeProfileIds?: string[];
      limit?: number;
    },
  ): Promise<DomainTalentProfile[]> {
    const props = job.snapshot();

    const qb = this.talentProfileRepository
      .createQueryBuilder("tp")
      .innerJoin("users", "u", "u.id = tp.user_id")
      .leftJoin(
        Collections.USER_BADGES,
        "ub",
        "ub.user_id = u.id AND ub.status = :badgeStatus AND ub.expires_at > NOW()",
        { badgeStatus: BadgeStatus.ACTIVE },
      )
      .where("tp.visibility = :visibility", {
        visibility: ProfileVisibility.PUBLIC,
      })
      .andWhere("tp.open_to_work = TRUE")
      .andWhere("u.deleted_at IS NULL")
      .andWhere("u.email_verified = TRUE");

    if (props.skills_required?.length) {
      qb.andWhere("tp.skills && :skills", { skills: props.skills_required });
    }

    if (props.work_preference) {
      qb.andWhere("tp.work_preference = :workPreference", {
        workPreference: props.work_preference,
      });
    }

    if (props.employment_type) {
      qb.andWhere("tp.employment_type = :employmentType", {
        employmentType: props.employment_type,
      });
    }

    if (props.salary_min != null) {
      qb.andWhere("(tp.salary_max IS NULL OR tp.salary_max >= :minSalary)", {
        minSalary: props.salary_min,
      });
    }

    if (props.salary_max != null) {
      qb.andWhere("(tp.salary_min IS NULL OR tp.salary_min <= :maxSalary)", {
        maxSalary: props.salary_max,
      });
    }

    const exclude = options?.excludeProfileIds?.filter(Boolean) ?? [];
    if (exclude.length > 0) {
      qb.andWhere("tp.id NOT IN (:...exclude)", { exclude });
    }

    const { entities, raw } = await qb
      .addSelect('ub.tier AS "badgeTier"')
      .addSelect('ub.expires_at AS "badgeExpiresAt"')
      .orderBy(
        "CASE WHEN ub.tier IS NOT NULL THEN 0 ELSE 1 END",
        "ASC",
      )
      .addOrderBy("tp.created_at", "DESC")
      .addOrderBy("tp.last_active_at", "DESC")
      .limit(options?.limit ?? 20)
      .getRawAndEntities();

    return entities.map((entity, index) => {
      let profile = this.toDomain(entity);
      const badgeTier = raw[index]?.badgeTier as BadgeTier | undefined;
      const badgeExpiresAt = raw[index]?.badgeExpiresAt as Date | null;
      if (badgeTier) {
        profile = profile.withBadge(
          badgeTier,
          badgeExpiresAt ? new Date(badgeExpiresAt) : null,
        );
      }
      return profile;
    });
  }

  async save(profile: DomainTalentProfile): Promise<DomainTalentProfile> {
    const props = profile.snapshot();
    const entity = await this.talentProfileRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Talent profile not found");
    Object.assign(entity, this.toPersistence(profile));
    const saved = await this.talentProfileRepository.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: TalentProfile): DomainTalentProfile {
    return DomainTalentProfile.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      first_name: entity.first_name,
      last_name: entity.last_name,
      country: entity.country,
      state_of_residence: entity.state_of_residence,
      gender: entity.gender,
      phone: entity.phone,
      professional_title: entity.professional_title,
      bio: entity.bio,
      years_of_experience: entity.years_of_experience,
      employment_type: entity.employment_type,
      work_preference: entity.work_preference,
      skills: entity.skills,
      resume_url: entity.resume_url,
      portfolio_url: entity.portfolio_url,
      linkedin_url: entity.linkedin_url,
      avatar_url: entity.avatar_url,
      visibility: entity.visibility,
      salary_min: entity.salary_min != null ? Number(entity.salary_min) : null,
      salary_max: entity.salary_max != null ? Number(entity.salary_max) : null,
      salary_currency: entity.salary_currency,
      availability_date: entity.availability_date,
      open_to_work: entity.open_to_work,
      last_active_at: entity.last_active_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
