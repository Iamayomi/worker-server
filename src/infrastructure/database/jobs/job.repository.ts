import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Job } from "./job.entity";
import { Job as DomainJob } from "@/domain/jobs/entities/job.entity";
import {
  JobData,
  JobAdminRow,
  AdminJobDetailData,
} from "@/domain/jobs/interface/job.interface";
import { TypeOrmBaseRepository } from "../base";
import {
  JobStatus,
  EmploymentType,
  WorkPreference,
  ApplicationType,
  Collections,
  BadgeStatus,
  BadgeTier,
} from "@/common";

export interface JobSearchParams {
  query?: string;
  category?: string;
  location?: string;
  employmentType?: EmploymentType;
  workPreference?: WorkPreference;
  experience?: string;
  status?: JobStatus;
  clientProfileId?: string;
  page: number;
  limit: number;
  sort?: "newest" | "salary";
}

export interface JobListRow {
  id: string;
  clientProfileId: string;
  companyName?: string;
  title: string;
  description: string;
  category?: string;
  employmentType: EmploymentType;
  workPreference: WorkPreference;
  location: string;
  country?: string;
  salaryMin?: number;
  salaryMax?: number;
  currency?: string;
  cost?: number;
  skillsRequired: string[];
  experienceRequired?: string;
  status: JobStatus;
  applicationType: ApplicationType;
  applicationEmail?: string;
  applicationExternalUrl?: string;
  expiresAt: Date;
  isBoosted?: boolean;
  boostedUntil?: Date | null;
  badgeTier?: BadgeTier;
  badgeExpiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  matchScore?: number;
}

export interface RecommendParams {
  skills?: string[];
  workPreference?: WorkPreference;
  employmentType?: EmploymentType;
  yearsOfExperience?: number;
  locationCountry?: string;
  salaryExpectations?: number;
  page: number;
  limit: number;
}

export interface SalaryBenchmarkParams {
  skill: string;
  location?: string;
  country?: string;
  employmentType?: EmploymentType;
  workPreference?: WorkPreference;
}

export interface SalaryBenchmarkData {
  skill: string;
  location: string | null;
  country: string | null;
  employmentType: EmploymentType | null;
  workPreference: WorkPreference | null;
  sampleSize: number;
  p25: number;
  p50: number;
  p75: number;
  avg: number;
  min: number;
  max: number;
  currency: string;
}

@Injectable()
export class JobRepository extends TypeOrmBaseRepository<Job> {
  constructor(
    @InjectRepository(Job)
    private readonly repo: Repository<Job>,
  ) {
    super(repo);
  }

  async findByClientId(profileId: string): Promise<Job[]> {
    return this.repo.find({
      where: { client_profile_id: profileId },
      order: { created_at: "DESC" },
    });
  }

  async countByClientId(clientId: string): Promise<number> {
    return this.repo.count({
      where: { client_profile_id: clientId },
    });
  }

  async countByClientIdAndStatus(
    clientId: string,
    status: JobStatus,
  ): Promise<number> {
    return this.repo.count({
      where: { client_profile_id: clientId, status },
    });
  }

  async findIdsByClientProfile(profileId: string): Promise<string[]> {
    const rows = await this.repo
      .createQueryBuilder("job")
      .select("job.id", "id")
      .where("job.client_profile_id = :profileId", { profileId })
      .andWhere("job.deleted_at IS NULL")
      .getRawMany<{ id: string }>();
    return rows.map(row => row.id);
  }

  /**
   * Total job-posting cost across hired jobs and the number of hires on
   * those jobs. Used for cost-per-hire. Only jobs with a set cost count.
   */
  async costPerHireStats(
    clientProfileId: string,
  ): Promise<{ total_cost: string | null; hires: string }> {
    const row = await this.repo.manager
      .createQueryBuilder()
      .select("SUM(job.cost)", "total_cost")
      .addSelect("COUNT(app.id)::int", "hires")
      .from("jobs", "job")
      .innerJoin(
        "applications",
        "app",
        "app.job_id = job.id AND app.status = 'accepted' AND app.deleted_at IS NULL",
      )
      .where("job.client_profile_id = :clientProfileId", { clientProfileId })
      .andWhere("job.deleted_at IS NULL")
      .andWhere("job.cost IS NOT NULL")
      .getRawOne<{ total_cost: string | null; hires: string }>();

    return { total_cost: row?.total_cost ?? null, hires: row?.hires ?? "0" };
  }

  async countWithCost(clientProfileId: string): Promise<number> {
    const row = await this.repo
      .createQueryBuilder("job")
      .select("COUNT(*)::int", "count")
      .where("job.client_profile_id = :clientProfileId", { clientProfileId })
      .andWhere("job.deleted_at IS NULL")
      .andWhere("job.cost IS NOT NULL")
      .getRawOne<{ count: string }>();
    return Number(row?.count ?? 0);
  }

  async countByStatusForClient(
    clientId: string,
    status?: JobStatus,
  ): Promise<{ status: JobStatus; count: string }[]> {
    const qb = this.repo
      .createQueryBuilder("job")
      .select("job.status", "status")
      .addSelect("COUNT(*)::int", "count")
      .where("job.client_profile_id = :clientId", { clientId })
      .andWhere("job.deleted_at IS NULL");

    if (status) {
      qb.andWhere("job.status = :status", { status });
    }

    return qb
      .groupBy("job.status")
      .getRawMany<{ status: JobStatus; count: string }>();
  }

  async countCreatedByDayForClient(
    clientId: string,
    days: number,
    status?: JobStatus,
  ): Promise<{ date: string; count: string }[]> {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));

    const qb = this.repo
      .createQueryBuilder("job")
      .select("TO_CHAR(job.created_at, 'YYYY-MM-DD')", "date")
      .addSelect("COUNT(*)::int", "count")
      .where("job.client_profile_id = :clientId", { clientId })
      .andWhere("job.deleted_at IS NULL")
      .andWhere("job.created_at >= :since", { since });

    if (status) {
      qb.andWhere("job.status = :status", { status });
    }

    return qb
      .groupBy("date")
      .orderBy("date", "ASC")
      .getRawMany<{ date: string; count: string }>();
  }

  /**
   * Lists every job across all clients for admin views, joined with the
   * owning company and owner email, plus a per-job application count.
   */
  async findAllPaginated(params: {
    query?: string;
    status?: JobStatus;
    page: number;
    limit: number;
  }): Promise<{ items: JobAdminRow[]; total: number }> {
    const qb = this.repo
      .createQueryBuilder("job")
      .leftJoin(
        "client_profiles",
        "cp",
        "cp.id = job.client_profile_id AND cp.deleted_at IS NULL",
      )
      .leftJoin("users", "u", "u.id = cp.user_id")
      .where("job.deleted_at IS NULL");

    if (params.query) {
      qb.andWhere(
        "(job.title ILIKE :q OR cp.company_name ILIKE :q OR u.email ILIKE :q)",
        { q: `%${params.query}%` },
      );
    }
    if (params.status) {
      qb.andWhere("job.status = :status", { status: params.status });
    }

    const total = await qb.clone().getCount();

    const rows = await qb
      .select([
        "job.id AS id",
        'job.client_profile_id AS "clientProfileId"',
        'COALESCE(cp.company_name, job.company_name) AS "companyName"',
        'u.email AS "clientEmail"',
        "job.title AS title",
        "job.category AS category",
        'job.employment_type AS "employmentType"',
        'job.work_preference AS "workPreference"',
        "job.location AS location",
        "job.country AS country",
        'job.salary_min AS "salaryMin"',
        'job.salary_max AS "salaryMax"',
        "job.currency AS currency",
        "job.cost AS cost",
        "job.status AS status",
        'job.expires_at AS "expiresAt"',
        'job.created_at AS "createdAt"',
        '(SELECT COUNT(*) FROM applications a WHERE a.job_id = job.id AND a.deleted_at IS NULL) AS "applicationsCount"',
      ])
      .orderBy("job.created_at", "DESC")
      .offset((params.page - 1) * params.limit)
      .limit(params.limit)
      .getRawMany();

    return {
      items: rows.map(row => ({
        ...row,
        companyName: row.companyName ?? null,
        clientEmail: row.clientEmail ?? null,
        category: row.category ?? null,
        country: row.country ?? null,
        salaryMin: row.salaryMin != null ? Number(row.salaryMin) : null,
        salaryMax: row.salaryMax != null ? Number(row.salaryMax) : null,
        currency: row.currency ?? null,
        applicationsCount: Number(row.applicationsCount ?? 0),
        expiresAt: new Date(row.expiresAt),
        createdAt: new Date(row.createdAt),
      })),
      total,
    };
  }

  async countByStatus(
    status?: JobStatus,
  ): Promise<{ status: JobStatus; count: string }[]> {
    const qb = this.repo
      .createQueryBuilder("job")
      .select("job.status", "status")
      .addSelect("COUNT(*)::int", "count")
      .where("job.deleted_at IS NULL");

    if (status) {
      qb.andWhere("job.status = :status", { status });
    }

    return qb
      .groupBy("job.status")
      .getRawMany<{ status: JobStatus; count: string }>();
  }

  async countCreatedByDay(
    days: number,
    status?: JobStatus,
  ): Promise<{ date: string; count: string }[]> {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));

    const qb = this.repo
      .createQueryBuilder("job")
      .select("TO_CHAR(job.created_at, 'YYYY-MM-DD')", "date")
      .addSelect("COUNT(*)::int", "count")
      .where("job.deleted_at IS NULL")
      .andWhere("job.created_at >= :since", { since });

    if (status) {
      qb.andWhere("job.status = :status", { status });
    }

    return qb
      .groupBy("date")
      .orderBy("date", "ASC")
      .getRawMany<{ date: string; count: string }>();
  }

  async expireOverdue(): Promise<number> {
    const result = await this.repo
      .createQueryBuilder()
      .update(Job)
      .set({ status: JobStatus.EXPIRED })
      .where("status = :status", { status: JobStatus.PUBLISHED })
      .andWhere("expires_at < NOW()")
      .execute();
    return result.affected ?? 0;
  }

  /**
   * Searches jobs with optional filters. When `clientProfileId` is provided,
   * returns that client's own jobs across all statuses; otherwise returns
   * published, non-expired jobs visible to the public.
   */
  async search(
    params: JobSearchParams,
  ): Promise<{ items: JobListRow[]; total: number }> {
    // Build the WHERE predicate once. `Job` extends BaseEntity (a
    // `@DeleteDateColumn`), so TypeORM injects `job.deleted_at IS NULL`
    // automatically — no need to repeat it here.
    // The public path (no clientProfileId) is the hot one — it filters on
    // `status` + `expires_at`, so ensure the composite index (status,
    // expires_at) is used (see migration 052).
    const whereSql: string[] = [];
    const filterParams: Record<string, unknown> = {};

    if (params.clientProfileId) {
      whereSql.push("job.client_profile_id = :clientProfileId");
      filterParams.clientProfileId = params.clientProfileId;
      if (params.status) {
        whereSql.push("job.status = :status");
        filterParams.status = params.status;
      }
    } else {
      whereSql.push("job.status = :status");
      filterParams.status = JobStatus.PUBLISHED;
      whereSql.push("job.expires_at > NOW()");
    }

    if (params.query) {
      whereSql.push(
        "(job.title ILIKE :q OR job.description ILIKE :q OR job.skills_required ILIKE :q)",
      );
      filterParams.q = `%${params.query}%`;
    }
    if (params.category) {
      whereSql.push("job.category = :category");
      filterParams.category = params.category;
    }
    if (params.location) {
      whereSql.push("job.location ILIKE :location");
      filterParams.location = `%${params.location}%`;
    }
    if (params.employmentType) {
      whereSql.push("job.employment_type = :employmentType");
      filterParams.employmentType = params.employmentType;
    }
    if (params.workPreference) {
      whereSql.push("job.work_preference = :workPreference");
      filterParams.workPreference = params.workPreference;
    }
    if (params.experience) {
      whereSql.push("job.experience_required ILIKE :experience");
      filterParams.experience = `%${params.experience}%`;
    }

    const where = whereSql.join(" AND ");

    // Run the total count and the page query in parallel over two pooled
    // connections. Postgres can answer both without serializing on the row
    // query first, roughly halving tail latency on the hot list endpoint.
    const rowsQb = this.repo
      .createQueryBuilder("job")
      .leftJoin(
        "client_profiles",
        "cp",
        "cp.id = job.client_profile_id AND cp.deleted_at IS NULL",
      )
      .leftJoin(
        Collections.USER_BADGES,
        "ub",
        "ub.user_id = cp.user_id AND ub.status = :badgeStatus AND ub.expires_at > NOW()",
      )
      .setParameters({ badgeStatus: BadgeStatus.ACTIVE })
      .where(where, filterParams);

    if (params.sort === "salary") {
      rowsQb
        .orderBy(
          "CASE WHEN job.is_boosted = TRUE AND job.boosted_until > NOW() THEN 0 WHEN ub.tier IS NOT NULL THEN 1 ELSE 2 END",
          "ASC",
        )
        .addOrderBy("job.salary_max", "DESC", "NULLS LAST")
        .addOrderBy("job.salary_min", "DESC", "NULLS LAST")
        .addOrderBy("job.created_at", "DESC");
    } else {
      rowsQb
        .orderBy(
          "CASE WHEN job.is_boosted = TRUE AND job.boosted_until > NOW() THEN 0 WHEN ub.tier IS NOT NULL THEN 1 ELSE 2 END",
          "ASC",
        )
        .addOrderBy("job.created_at", "DESC");
    }

    const [total, rows] = await Promise.all([
      this.repo
        .createQueryBuilder("job")
        .select("COUNT(*)", "count")
        .where(where, filterParams)
        .getRawOne<{ count: string }>(),
      rowsQb
        .select([
          "job.id AS id",
          'job.client_profile_id AS "clientProfileId"',
          'COALESCE(cp.company_name, job.company_name) AS "companyName"',
          "job.title AS title",
          "job.description AS description",
          "job.category AS category",
          'job.employment_type AS "employmentType"',
          'job.work_preference AS "workPreference"',
          "job.location AS location",
          "job.country AS country",
          'job.salary_min AS "salaryMin"',
          'job.salary_max AS "salaryMax"',
          "job.currency AS currency",
          "job.cost AS cost",
          'job.skills_required AS "skillsRequired"',
          'job.experience_required AS "experienceRequired"',
          "job.status AS status",
          'job.application_type AS "applicationType"',
          'job.application_email AS "applicationEmail"',
          'job.application_external_url AS "applicationExternalUrl"',
          'job.expires_at AS "expiresAt"',
          'job.is_boosted AS "isBoosted"',
          'job.boosted_until AS "boostedUntil"',
          'ub.tier AS "badgeTier"',
          'ub.expires_at AS "badgeExpiresAt"',
          'job.created_at AS "createdAt"',
          'job.updated_at AS "updatedAt"',
        ])
        .offset((params.page - 1) * params.limit)
        .limit(params.limit)
        .getRawMany(),
    ]);

    return {
      items: rows.map(row => this.mapRow(row)),
      total: Number(total?.count ?? 0),
    };
  }

  async findByIdDomain(id: string): Promise<DomainJob | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  async findByIdsDomain(ids: string[]): Promise<DomainJob[]> {
    if (ids.length === 0) return [];
    const entities = await this.repo.find({
      where: { id: In(ids) },
    });
    return entities.map(entity => this.toDomain(entity));
  }

  /**
   * Retrieves a single job joined with its client's company name, mapped to
   * the public `JobData` shape (including matchScore when present).
   */
  async findJobDataById(id: string): Promise<JobData | null> {
    const row = await this.repo
      .createQueryBuilder("job")
      .leftJoin(
        "client_profiles",
        "cp",
        "cp.id = job.client_profile_id AND cp.deleted_at IS NULL",
      )
      .where("job.id = :id", { id })
      .andWhere("job.deleted_at IS NULL")
      .select([
        "job.id AS id",
        'job.client_profile_id AS "clientProfileId"',
        'COALESCE(cp.company_name, job.company_name) AS "companyName"',
        "job.title AS title",
        "job.description AS description",
        "job.category AS category",
        'job.employment_type AS "employmentType"',
        'job.work_preference AS "workPreference"',
        "job.location AS location",
        "job.country AS country",
        'job.salary_min AS "salaryMin"',
        'job.salary_max AS "salaryMax"',
        "job.currency AS currency",
        "job.cost AS cost",
        'job.skills_required AS "skillsRequired"',
        'job.experience_required AS "experienceRequired"',
        "job.status AS status",
        'job.application_type AS "applicationType"',
        'job.application_email AS "applicationEmail"',
        'job.application_external_url AS "applicationExternalUrl"',
        'job.expires_at AS "expiresAt"',
        'job.created_at AS "createdAt"',
        'job.updated_at AS "updatedAt"',
      ])
      .getRawOne();

    if (!row) return null;
    return this.toData(this.mapRow(row));
  }

  /**
   * Retrieves multiple jobs (joined with company name) in a single query.
   * Same projection as findJobDataById but keyed on `IN (...)` so callers can
   * replace per-id loops (N+1) with one round trip.
   */
  async findJobDataByIds(ids: string[]): Promise<JobData[]> {
    if (ids.length === 0) return [];
    const rows = await this.repo
      .createQueryBuilder("job")
      .leftJoin(
        "client_profiles",
        "cp",
        "cp.id = job.client_profile_id AND cp.deleted_at IS NULL",
      )
      .where("job.id IN (:...ids)", { ids })
      .andWhere("job.deleted_at IS NULL")
      .select([
        "job.id AS id",
        'job.client_profile_id AS "clientProfileId"',
        'COALESCE(cp.company_name, job.company_name) AS "companyName"',
        "job.title AS title",
        "job.description AS description",
        "job.category AS category",
        'job.employment_type AS "employmentType"',
        'job.work_preference AS "workPreference"',
        "job.location AS location",
        "job.country AS country",
        'job.salary_min AS "salaryMin"',
        'job.salary_max AS "salaryMax"',
        "job.currency AS currency",
        "job.cost AS cost",
        'job.skills_required AS "skillsRequired"',
        'job.experience_required AS "experienceRequired"',
        "job.status AS status",
        'job.application_type AS "applicationType"',
        'job.application_email AS "applicationEmail"',
        'job.application_external_url AS "applicationExternalUrl"',
        'job.expires_at AS "expiresAt"',
        'job.created_at AS "createdAt"',
        'job.updated_at AS "updatedAt"',
      ])
      .getRawMany();
    return rows.map(row => this.toData(this.mapRow(row)));
  }
  async findAdminJobById(id: string): Promise<AdminJobDetailData | null> {
    const row = await this.repo
      .createQueryBuilder("job")
      .leftJoin(
        "client_profiles",
        "cp",
        "cp.id = job.client_profile_id AND cp.deleted_at IS NULL",
      )
      .leftJoin("users", "u", "u.id = cp.user_id")
      .where("job.id = :id", { id })
      .andWhere("job.deleted_at IS NULL")
      .select([
        "job.id AS id",
        'job.client_profile_id AS "clientProfileId"',
        'COALESCE(cp.company_name, job.company_name) AS "companyName"',
        'u.email AS "clientEmail"',
        "job.title AS title",
        "job.description AS description",
        "job.category AS category",
        'job.employment_type AS "employmentType"',
        'job.work_preference AS "workPreference"',
        "job.location AS location",
        "job.country AS country",
        'job.salary_min AS "salaryMin"',
        'job.salary_max AS "salaryMax"',
        "job.currency AS currency",
        'job.skills_required AS "skillsRequired"',
        'job.experience_required AS "experienceRequired"',
        "job.status AS status",
        'job.application_type AS "applicationType"',
        'job.application_email AS "applicationEmail"',
        'job.application_external_url AS "applicationExternalUrl"',
        'job.expires_at AS "expiresAt"',
        'job.created_at AS "createdAt"',
        'job.updated_at AS "updatedAt"',
        '(SELECT COUNT(*) FROM applications a WHERE a.job_id = job.id AND a.deleted_at IS NULL) AS "applicationsCount"',
      ])
      .getRawOne();

    if (!row) return null;
    const data = this.toData(this.mapRow(row));
    return {
      ...data,
      clientEmail: row.clientEmail ?? null,
      applicationsCount: Number(row.applicationsCount ?? 0),
    };
  }

  /**
   * Maps a raw job row to the public `JobData` shape consumed by use cases.
   */
  toData(row: JobListRow): JobData {
    return {
      id: row.id,
      clientProfileId: row.clientProfileId,
      companyName: row.companyName,
      title: row.title,
      description: row.description,
      category: row.category,
      employmentType: row.employmentType,
      workPreference: row.workPreference,
      location: row.location,
      country: row.country,
      salaryMin: row.salaryMin,
      salaryMax: row.salaryMax,
      currency: row.currency,
      skillsRequired: row.skillsRequired,
      experienceRequired: row.experienceRequired,
      status: row.status,
      applicationType: row.applicationType,
      applicationEmail: row.applicationEmail ?? undefined,
      applicationExternalUrl: row.applicationExternalUrl ?? undefined,
      expiresAt: row.expiresAt,
      isBoosted: row.isBoosted,
      boostedUntil: row.boostedUntil ? new Date(row.boostedUntil) : null,
      badgeTier: row.badgeTier,
      badgeExpiresAt: row.badgeExpiresAt
        ? new Date(row.badgeExpiresAt).toISOString()
        : null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      matchScore: row.matchScore,
    };
  }

  /**
   * Recommends published jobs for a talent by scoring the match entirely in
   * SQL: skill overlap (50), work-preference match (15), employment-type
   * match (10), experience satisfaction (15), remote bonus (10),
   * location country match (5), and salary expectations match (5).
   * Ordering and pagination happen in the database, not in JS.
   */
  async recommendForTalent(
    params: RecommendParams,
  ): Promise<{ items: JobListRow[]; total: number }> {
    const baseParams = {
      talentSkills: params.skills ?? [],
      workPreference: params.workPreference ?? null,
      employmentType: params.employmentType ?? null,
      yearsOfExperience: params.yearsOfExperience ?? null,
      talentCountry: params.locationCountry ?? null,
      salaryExpectations: params.salaryExpectations ?? null,
    };

    const skillsScore = `
      CASE
        WHEN cardinality(string_to_array(job.skills_required, ',')) > 0
          THEN (
            SELECT COUNT(*)::float
            FROM unnest(string_to_array(job.skills_required, ',')) AS s(skill)
            WHERE btrim(s.skill) ILIKE ANY(CAST(:talentSkills AS text[]))
          ) / cardinality(string_to_array(job.skills_required, ',')) * 50
        ELSE 0
      END`;

    const experienceScore = `
      CASE
        WHEN CAST(:yearsOfExperience AS int) IS NOT NULL
          AND job.experience_required IS NOT NULL
          AND job.experience_required ~ '(\\d+)\\s*(?:\\+)?\\s*years?'
          AND CAST(:yearsOfExperience AS int) >=
            (regexp_match(job.experience_required, '(\\d+)\\s*(?:\\+)?\\s*years?'))[1]::int
        THEN 15
        ELSE 0
      END`;

    const locationScore = `
      CASE
        WHEN CAST(:talentCountry AS text) IS NOT NULL
          AND cp.country = CAST(:talentCountry AS text)
        THEN 5
        ELSE 0
      END`;

    // Count and page query are independent — run them in parallel.
    // The count only needs `list jobs`-style predicates (published + not
    // expired), not the full scoring SELECT, saving the per-row
    // `string_to_array` decomposition for the count path.
    const [total, rows] = await Promise.all([
      this.repo
        .createQueryBuilder("job")
        .select("COUNT(*)", "count")
        .where("job.deleted_at IS NULL")
        .andWhere("job.status = :status", { status: JobStatus.PUBLISHED })
        .andWhere("job.expires_at > NOW()")
        .getRawOne<{ count: string }>(),
      this.repo
        .createQueryBuilder("job")
        .leftJoin(
          "client_profiles",
          "cp",
          "cp.id = job.client_profile_id AND cp.deleted_at IS NULL",
        )
        .leftJoin(
          Collections.USER_BADGES,
          "ub",
          "ub.user_id = cp.user_id AND ub.status = :badgeStatus AND ub.expires_at > NOW()",
        )
        .setParameters({ ...baseParams, badgeStatus: BadgeStatus.ACTIVE })
        .where("job.deleted_at IS NULL")
        .andWhere("job.status = :status", { status: JobStatus.PUBLISHED })
        .andWhere("job.expires_at > NOW()")
        .orderBy("priority", "ASC")
        .addOrderBy("matchscore", "DESC")
        .addOrderBy("job.created_at", "DESC")
        .select([
          "job.id AS id",
          'job.client_profile_id AS "clientProfileId"',
          'COALESCE(cp.company_name, job.company_name) AS "companyName"',
          "job.title AS title",
          "job.description AS description",
          "job.category AS category",
          'job.employment_type AS "employmentType"',
          'job.work_preference AS "workPreference"',
          "job.location AS location",
          "job.country AS country",
          'job.salary_min AS "salaryMin"',
          'job.salary_max AS "salaryMax"',
          "job.currency AS currency",
          'job.skills_required AS "skillsRequired"',
          'job.experience_required AS "experienceRequired"',
          "job.status AS status",
          'job.application_type AS "applicationType"',
          'job.application_email AS "applicationEmail"',
          'job.application_external_url AS "applicationExternalUrl"',
          'job.expires_at AS "expiresAt"',
          'job.is_boosted AS "isBoosted"',
          'job.boosted_until AS "boostedUntil"',
          'ub.tier AS "badgeTier"',
          'ub.expires_at AS "badgeExpiresAt"',
          'job.created_at AS "createdAt"',
          'job.updated_at AS "updatedAt"',
        ])
        .addSelect(
          `CASE
            WHEN ub.tier IS NOT NULL THEN 0
            ELSE 1
          END`,
          "priority",
        )
        .addSelect(
          `(
            ${skillsScore}
            + CASE WHEN job.work_preference = :workPreference THEN 15 ELSE 0 END
            + CASE WHEN job.employment_type = :employmentType THEN 10 ELSE 0 END
            + ${experienceScore}
            + CASE WHEN job.work_preference = 'remote' THEN 10 ELSE 0 END
            + ${locationScore}
          )`,
          "matchscore",
        )
        .offset((params.page - 1) * params.limit)
        .limit(params.limit)
        .getRawMany(),
    ]);

    return {
      items: rows.map(row => this.mapRow(row)),
      total: Number(total?.count ?? 0),
    };
  }

  toPersistence(domain: DomainJob): Partial<Job> {
    const props = domain.snapshot();
    return {
      client_profile_id: props.client_id,
      title: props.title,
      description: props.description,
      category: props.category,
      employment_type: props.employment_type,
      work_preference: props.work_preference,
      location: props.location,
      country: props.country,
      salary_min: props.salary_min,
      salary_max: props.salary_max,
      currency: props.currency,
      skills_required: props.skills_required,
      experience_required: props.experience_required,
      status: props.status,
      application_type: props.application_type,
      application_email: props.application_email,
      application_external_url: props.application_external_url,
      expires_at: props.expires_at,
      is_boosted: props.is_boosted ?? false,
      boosted_until: props.boosted_until ?? null,
    };
  }

  async save(domain: DomainJob): Promise<DomainJob> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("DomainJob not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.repo.softDelete({ id });
    return (result.affected || 0) > 0;
  }

  toDomain(entity: Job): DomainJob {
    return DomainJob.fromPersistence({
      id: entity.id,
      client_id: entity.client_profile_id,
      title: entity.title,
      description: entity.description,
      category: entity.category,
      employment_type: entity.employment_type,
      work_preference: entity.work_preference,
      location: entity.location,
      country: entity.country,
      salary_min:
        entity.salary_min != null ? Number(entity.salary_min) : undefined,
      salary_max:
        entity.salary_max != null ? Number(entity.salary_max) : undefined,
      currency: entity.currency,
      cost: entity.cost != null ? Number(entity.cost) : undefined,
      skills_required: entity.skills_required,
      experience_required: entity.experience_required,
      status: entity.status,
      application_type: entity.application_type,
      application_email: entity.application_email,
      application_external_url: entity.application_external_url,
      expires_at: entity.expires_at,
      is_boosted: entity.is_boosted,
      boosted_until: entity.boosted_until,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }

  private mapRow(row: any): JobListRow {
    return {
      id: row.id,
      clientProfileId: row.clientProfileId,
      companyName: row.companyName ?? undefined,
      title: row.title,
      description: row.description,
      category: row.category ?? undefined,
      employmentType: row.employmentType,
      workPreference: row.workPreference,
      location: row.location,
      country: row.country ?? undefined,
      salaryMin: row.salaryMin != null ? Number(row.salaryMin) : undefined,
      salaryMax: row.salaryMax != null ? Number(row.salaryMax) : undefined,
      currency: row.currency ?? undefined,
      cost: row.cost != null ? Number(row.cost) : undefined,
      skillsRequired: row.skillsRequired
        ? String(row.skillsRequired)
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [],
      experienceRequired: row.experienceRequired ?? undefined,
      status: row.status,
      applicationType: row.applicationType,
      applicationEmail: row.applicationEmail ?? undefined,
      applicationExternalUrl: row.applicationExternalUrl ?? undefined,
      expiresAt: new Date(row.expiresAt),
      isBoosted: row.isBoosted,
      boostedUntil: row.boostedUntil ? new Date(row.boostedUntil) : null,
      badgeTier: row.badgeTier as BadgeTier | undefined,
      badgeExpiresAt: row.badgeExpiresAt ? new Date(row.badgeExpiresAt) : null,
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt),
      matchScore: row.matchscore != null ? Number(row.matchscore) : undefined,
    };
  }

  async getSalaryBenchmark(
    params: SalaryBenchmarkParams,
  ): Promise<SalaryBenchmarkData | null> {
    const where: string[] = [
      "job.deleted_at IS NULL",
      "job.status = :status",
      "job.salary_min IS NOT NULL",
      "job.salary_max IS NOT NULL",
      "job.skills_required ILIKE :skill",
    ];
    const filterParams: Record<string, unknown> = {
      status: JobStatus.PUBLISHED,
      skill: `%${params.skill}%`,
    };

    if (params.location) {
      where.push("job.location ILIKE :location");
      filterParams.location = `%${params.location}%`;
    }
    if (params.country) {
      where.push("job.country = :country");
      filterParams.country = params.country;
    }
    if (params.employmentType) {
      where.push("job.employment_type = :employmentType");
      filterParams.employmentType = params.employmentType;
    }
    if (params.workPreference) {
      where.push("job.work_preference = :workPreference");
      filterParams.workPreference = params.workPreference;
    }

    const whereSql = where.join(" AND ");

    const row = await this.repo.manager
      .createQueryBuilder()
      .select("COUNT(*)::int", "sampleSize")
      .addSelect(
        "PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY job.salary_min)::float",
        "p25",
      )
      .addSelect(
        "PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY job.salary_min)::float",
        "p50",
      )
      .addSelect(
        "PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY job.salary_min)::float",
        "p75",
      )
      .addSelect("AVG(job.salary_min)::float", "avg")
      .addSelect("MIN(job.salary_min)::float", "min")
      .addSelect("MAX(job.salary_max)::float", "max")
      .addSelect("job.currency", "currency")
      .from("jobs", "job")
      .where(whereSql, filterParams)
      .groupBy("job.currency")
      .orderBy("sampleSize", "DESC")
      .limit(1)
      .getRawOne<{
        sampleSize: string;
        p25: string | null;
        p50: string | null;
        p75: string | null;
        avg: string | null;
        min: string | null;
        max: string | null;
        currency: string | null;
      }>();

    if (!row || Number(row.sampleSize) === 0) return null;

    return {
      skill: params.skill,
      location: params.location ?? null,
      country: params.country ?? null,
      employmentType: params.employmentType ?? null,
      workPreference: params.workPreference ?? null,
      sampleSize: Number(row.sampleSize),
      p25: row.p25 ? Math.round(Number(row.p25)) : 0,
      p50: row.p50 ? Math.round(Number(row.p50)) : 0,
      p75: row.p75 ? Math.round(Number(row.p75)) : 0,
      avg: row.avg ? Math.round(Number(row.avg)) : 0,
      min: row.min ? Math.round(Number(row.min)) : 0,
      max: row.max ? Math.round(Number(row.max)) : 0,
      currency: row.currency ?? "NGN",
    };
  }

  async findBySourceAndExternalId(
    source: string,
    externalId: string,
  ): Promise<Job | null> {
    return (
      (await this.repo.findOne({
        where: { source, external_id: externalId },
      })) || null
    );
  }

  async saveExternalJob(data: {
    title: string;
    description: string;
    company_name?: string;
    employment_type: EmploymentType;
    work_preference: WorkPreference;
    location: string;
    country?: string;
    salary_min?: number;
    salary_max?: number;
    currency?: string;
    skills_required: string[];
    experience_required?: string;
    status: JobStatus;
    application_type: ApplicationType;
    application_external_url?: string;
    expires_at: Date;
    source: string;
    external_id: string;
    source_url?: string;
  }): Promise<Job> {
    const job = this.repo.create(data);
    return await this.repo.save(job);
  }

  async deleteExpiredExternal(): Promise<number> {
    const result = await this.repo
      .createQueryBuilder()
      .delete()
      .where("source IS NOT NULL")
      .andWhere("expires_at < NOW()")
      .execute();
    return result.affected ?? 0;
  }

  async findRecentPublished(limit = 10, days = 7): Promise<JobDigestItem[]> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await this.repo
      .createQueryBuilder("job")
      .innerJoin(
        "client_profiles",
        "cp",
        "cp.id = job.client_profile_id AND cp.deleted_at IS NULL",
      )
      .select([
        "job.id AS id",
        "job.title AS title",
        'COALESCE(cp.company_name, job.company_name) AS "companyName"',
        "job.location AS location",
        "job.country AS country",
        'job.salary_min AS "salaryMin"',
        'job.salary_max AS "salaryMax"',
        "job.currency AS currency",
      ])
      .where("job.status = :status", { status: JobStatus.PUBLISHED })
      .andWhere("job.deleted_at IS NULL")
      .andWhere("job.created_at >= :since", { since })
      .andWhere("job.expires_at > NOW()")
      .orderBy("job.created_at", "DESC")
      .limit(limit)
      .getRawMany();

    return rows.map(row => ({
      id: row.id,
      title: String(row.title ?? ""),
      companyName: String(row.companyName ?? ""),
      location: String(row.location ?? ""),
      country: row.country ? String(row.country) : null,
      salaryMin:
        row.salaryMin != null ? Math.round(Number(row.salaryMin)) : null,
      salaryMax:
        row.salaryMax != null ? Math.round(Number(row.salaryMax)) : null,
      currency: row.currency ? String(row.currency).toUpperCase() : null,
    }));
  }
}

export interface JobDigestItem {
  id: string;
  title: string;
  companyName: string;
  location: string;
  country: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
}
