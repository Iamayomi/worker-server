import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { TalentProfile } from "./talent-profile.entity";
import { TalentProfile as DomainTalentProfile } from "@/domain/talent-profile/entities/talent-profile.entity";
import { Job as DomainJob } from "@/domain/jobs/entities/job.entity";
import { TypeOrmBaseRepository } from "../base";
import { ProfileVisibility, EmploymentType, WorkPreference } from "@/common";

export interface JobAlertTarget {
  userId: string;
  email: string;
}

export interface TalentSearchOptions {
  query?: string;
  skills?: string[];
  country?: string;
  employmentType?: EmploymentType;
  workPreference?: WorkPreference;
  minYearsExperience?: number;
  maxYearsExperience?: number;
  minSalary?: number;
  maxSalary?: number;
  availableBefore?: string;
  openToWorkOnly?: boolean;
  verifiedOnly?: boolean;
  sort?: "newest" | "experience" | "recently_active";
  page: number;
  limit: number;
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
    const entities = await this.talentProfileRepository
      .createQueryBuilder("tp")
      .where("tp.first_name ILIKE :q", { q: `%${query}%` })
      .orWhere("tp.last_name ILIKE :q", { q: `%${query}%` })
      .andWhere("tp.visibility = :visibility", {
        visibility: ProfileVisibility.PUBLIC,
      })
      .orderBy("tp.created_at", "DESC")
      .limit(limit)
      .getMany();
    return entities.map(entity => this.toDomain(entity));
  }

  async searchTalents(options: TalentSearchOptions): Promise<{
    items: DomainTalentProfile[];
    total: number;
  }> {
    const qb = this.talentProfileRepository
      .createQueryBuilder("tp")
      .where("tp.visibility = :visibility", {
        visibility: ProfileVisibility.PUBLIC,
      });

    if (options.query) {
      const search = `%${options.query}%`;
      qb.andWhere(
        `(
          tp.first_name ILIKE :search OR
          tp.last_name ILIKE :search OR
          tp.professional_title ILIKE :search OR
          tp.bio ILIKE :search
        )`,
        { search },
      );
    }

    if (options.skills?.length) {
      qb.andWhere("tp.skills && :skills", { skills: options.skills });
    }

    if (options.country) {
      qb.andWhere("tp.country ILIKE :country", {
        country: `%${options.country}%`,
      });
    }

    if (options.employmentType) {
      qb.andWhere("tp.employment_type = :employmentType", {
        employmentType: options.employmentType,
      });
    }

    if (options.workPreference) {
      qb.andWhere("tp.work_preference = :workPreference", {
        workPreference: options.workPreference,
      });
    }

    if (options.minYearsExperience != null) {
      qb.andWhere("tp.years_of_experience >= :minYears", {
        minYears: options.minYearsExperience,
      });
    }

    if (options.maxYearsExperience != null) {
      qb.andWhere("tp.years_of_experience <= :maxYears", {
        maxYears: options.maxYearsExperience,
      });
    }

    // Salary overlap: keep profiles whose expectations intersect the
    // employer's budget. Profiles without expectations always match.
    if (options.minSalary != null) {
      qb.andWhere("(tp.salary_max IS NULL OR tp.salary_max >= :minSalary)", {
        minSalary: options.minSalary,
      });
    }

    if (options.maxSalary != null) {
      qb.andWhere("(tp.salary_min IS NULL OR tp.salary_min <= :maxSalary)", {
        maxSalary: options.maxSalary,
      });
    }

    if (options.availableBefore) {
      qb.andWhere(
        "(tp.availability_date IS NULL OR tp.availability_date <= :availableBefore)",
        { availableBefore: options.availableBefore },
      );
    }

    if (options.openToWorkOnly) {
      qb.andWhere("tp.open_to_work = TRUE");
    }

    if (options.verifiedOnly) {
      qb.innerJoin(
        "users",
        "verified_user",
        "verified_user.id = tp.user_id AND verified_user.email_verified = TRUE AND verified_user.deleted_at IS NULL",
      );
    }

    const sort = options.sort ?? "newest";
    const orderQb =
      sort === "experience"
        ? qb.orderBy("tp.years_of_experience", "DESC", "NULLS LAST")
        : sort === "recently_active"
          ? qb.orderBy("tp.last_active_at", "DESC", "NULLS LAST")
          : qb.orderBy("tp.created_at", "DESC");

    const [entities, total] = await orderQb
      .addOrderBy("tp.created_at", "DESC")
      .skip((options.page - 1) * options.limit)
      .take(options.limit)
      .getManyAndCount();

    return { items: entities.map(entity => this.toDomain(entity)), total };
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
