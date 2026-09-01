import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Application } from "./application.entity";
import { ApplicationEvent } from "./application-event.entity";
import { Application as DomainApplication } from "@/domain/applications/entities/application.entity";
import { ApplicationEvent as DomainApplicationEvent } from "@/domain/applications/entities/application-event.entity";
import { TypeOrmBaseRepository } from "../base";
import {
  ApplicationStatus,
  AccountType,
  Collections,
  JobStatus,
} from "@/common";

export interface ApplicationSearchParams {
  jobId?: string;
  talentProfileId?: string;
  status?: ApplicationStatus;
  page: number;
  limit: number;
}

export interface ApplicationAdminSearchParams {
  status?: ApplicationStatus;
  accountType?: AccountType;
  query?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ApplicationRepository extends TypeOrmBaseRepository<Application> {
  constructor(
    @InjectRepository(Application)
    private readonly appRepo: Repository<Application>,
    @InjectRepository(ApplicationEvent)
    private readonly eventRepo: Repository<ApplicationEvent>,
  ) {
    super(appRepo);
  }

  async findByIdDomain(id: string): Promise<DomainApplication | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  async findByJobAndTalent(
    jobId: string,
    talentProfileId: string,
  ): Promise<DomainApplication | null> {
    const entity = await this.appRepo.findOne({
      where: { job_id: jobId, talent_profile_id: talentProfileId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  /**
   * Returns the subset of the given talent profile ids that have applied to the
   * job, in a single query. Replaces the per-candidate N+1 resolution loop.
   */
  async findAppliedTalentProfileIdsByJob(
    jobId: string,
    talentProfileIds: string[],
  ): Promise<string[]> {
    if (talentProfileIds.length === 0) return [];
    const entities = await this.appRepo.find({
      where: {
        job_id: jobId,
        talent_profile_id: In(talentProfileIds),
      },
      select: { talent_profile_id: true },
    });
    return Array.from(new Set(entities.map(e => e.talent_profile_id)));
  }

  async existsApplicationBetweenClientAndTalent(
    clientProfileId: string,
    talentProfileId: string,
  ): Promise<boolean> {
    const count = await this.appRepo
      .createQueryBuilder("app")
      .innerJoin(
        Collections.JOBS,
        "job",
        "job.id = app.job_id AND job.client_profile_id = :clientProfileId",
        { clientProfileId },
      )
      .where("app.talent_profile_id = :talentProfileId", { talentProfileId })
      .getCount();
    return count > 0;
  }

  async findEntitiesByJobId(jobId: string): Promise<Application[]> {
    return this.appRepo.find({
      where: { job_id: jobId },
      order: { created_at: "DESC" },
    });
  }

  async search(
    params: ApplicationSearchParams,
  ): Promise<{ items: Application[]; total: number }> {
    const qb = this.appRepo.createQueryBuilder("app");

    if (params.jobId) {
      qb.andWhere("app.job_id = :jobId", { jobId: params.jobId });
    }
    if (params.talentProfileId) {
      qb.andWhere("app.talent_profile_id = :talentProfileId", {
        talentProfileId: params.talentProfileId,
      });
    }
    if (params.status) {
      qb.andWhere("app.status = :status", { status: params.status });
    }

    qb.orderBy("app.created_at", "DESC");

    const total = await qb.clone().getCount();
    const items = await qb
      .offset((params.page - 1) * params.limit)
      .limit(params.limit)
      .getMany();

    return { items, total };
  }

  async findAllPaginated(params: ApplicationAdminSearchParams): Promise<{
    items: {
      id: string;
      jobId: string;
      jobTitle: string;
      companyName: string | null;
      clientEmail: string | null;
      talentProfileId: string;
      applicantEmail: string | null;
      applicantAccountType: AccountType | null;
      status: ApplicationStatus;
      proposedRate: string | null;
      currency: string | null;
      createdAt: Date;
    }[];
    total: number;
  }> {
    const qb = this.appRepo
      .createQueryBuilder("app")
      .innerJoin(
        Collections.JOBS,
        "job",
        "job.id = app.job_id AND job.deleted_at IS NULL",
      )
      .leftJoin(
        Collections.CLIENT_PROFILES,
        "cp",
        "cp.id = job.client_profile_id AND cp.deleted_at IS NULL",
      )
      .leftJoin(Collections.USERS, "cu", "cu.id = cp.user_id")
      .leftJoin(
        Collections.TALENT_PROFILES,
        "tp",
        "tp.id = app.talent_profile_id AND tp.deleted_at IS NULL",
      )
      .leftJoin(Collections.USERS, "tu", "tu.id = tp.user_id")
      .where("app.deleted_at IS NULL");

    if (params.status) {
      qb.andWhere("app.status = :status", { status: params.status });
    }
    if (params.accountType) {
      qb.andWhere("tu.account_type = :accountType", {
        accountType: params.accountType,
      });
    }
    if (params.query) {
      qb.andWhere(
        "(job.title ILIKE :q OR tu.email ILIKE :q OR cp.company_name ILIKE :q)",
        { q: `%${params.query}%` },
      );
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .select([
        "app.id AS id",
        'app.job_id AS "jobId"',
        'job.title AS "jobTitle"',
        'cp.company_name AS "companyName"',
        'cu.email AS "clientEmail"',
        'app.talent_profile_id AS "talentProfileId"',
        'tu.email AS "applicantEmail"',
        'tu.account_type AS "applicantAccountType"',
        "app.status AS status",
        'app.proposed_rate AS "proposedRate"',
        "app.currency AS currency",
        'app.created_at AS "createdAt"',
      ])
      .orderBy("app.created_at", "DESC")
      .offset((params.page - 1) * params.limit)
      .limit(params.limit)
      .getRawMany();

    return {
      items: rows.map(row => ({
        ...row,
        createdAt: new Date(row.createdAt),
      })),
      total,
    };
  }

  async countAllStats(): Promise<{
    total: number;
    byStatus: Record<string, number>;
    byAccountType: Record<string, number>;
  }> {
    const rows = await this.appRepo
      .createQueryBuilder("app")
      .innerJoin(
        Collections.TALENT_PROFILES,
        "tp",
        "tp.id = app.talent_profile_id AND tp.deleted_at IS NULL",
      )
      .innerJoin(Collections.USERS, "tu", "tu.id = tp.user_id")
      .select("app.status", "status")
      .addSelect("tu.account_type", "accountType")
      .addSelect("COUNT(*)::int", "count")
      .where("app.deleted_at IS NULL")
      .groupBy("app.status")
      .addGroupBy("tu.account_type")
      .getRawMany<{
        status: string;
        accountType: AccountType;
        count: number;
      }>();

    const byStatus: Record<string, number> = {};
    const byAccountType: Record<string, number> = {};
    let total = 0;
    for (const row of rows) {
      total += row.count;
      byStatus[row.status] = (byStatus[row.status] ?? 0) + row.count;
      byAccountType[row.accountType] =
        (byAccountType[row.accountType] ?? 0) + row.count;
    }
    return { total, byStatus, byAccountType };
  }

  async countByJobId(jobId: string): Promise<number> {
    return this.appRepo.count({ where: { job_id: jobId } });
  }

  async countByStatusForTalent(
    talentProfileId: string,
  ): Promise<{ status: ApplicationStatus; count: string }[]> {
    return this.appRepo
      .createQueryBuilder("app")
      .select("app.status", "status")
      .addSelect("COUNT(*)::int", "count")
      .where("app.talent_profile_id = :talentProfileId", { talentProfileId })
      .groupBy("app.status")
      .getRawMany<{ status: ApplicationStatus; count: string }>();
  }

  async countCreatedByDayForTalent(
    talentProfileId: string,
    days: number,
  ): Promise<{ date: string; count: string }[]> {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));

    return this.appRepo
      .createQueryBuilder("app")
      .select("TO_CHAR(app.created_at, 'YYYY-MM-DD')", "date")
      .addSelect("COUNT(*)::int", "count")
      .where("app.talent_profile_id = :talentProfileId", { talentProfileId })
      .andWhere("app.created_at >= :since", { since })
      .groupBy("date")
      .orderBy("date", "ASC")
      .getRawMany<{ date: string; count: string }>();
  }

  async countByStatusForClientJobs(
    clientProfileId: string,
    jobStatus?: JobStatus,
  ): Promise<{ status: ApplicationStatus; count: string }[]> {
    const qb = this.appRepo
      .createQueryBuilder("app")
      .innerJoin(
        "jobs",
        "job",
        "job.id = app.job_id AND job.deleted_at IS NULL",
      )
      .select("app.status", "status")
      .addSelect("COUNT(*)::int", "count")
      .where("job.client_profile_id = :clientProfileId", { clientProfileId });

    if (jobStatus) {
      qb.andWhere("job.status = :jobStatus", { jobStatus });
    }

    return qb
      .groupBy("app.status")
      .getRawMany<{ status: ApplicationStatus; count: string }>();
  }

  async countByStatus(
    jobStatus?: JobStatus,
  ): Promise<{ status: ApplicationStatus; count: string }[]> {
    const qb = this.appRepo
      .createQueryBuilder("app")
      .innerJoin(
        "jobs",
        "job",
        "job.id = app.job_id AND job.deleted_at IS NULL",
      )
      .select("app.status", "status")
      .addSelect("COUNT(*)::int", "count");

    if (jobStatus) {
      qb.andWhere("job.status = :jobStatus", { jobStatus });
    }

    return qb
      .groupBy("app.status")
      .getRawMany<{ status: ApplicationStatus; count: string }>();
  }

  async countCreatedByDay(
    days: number,
    jobStatus?: JobStatus,
  ): Promise<{ date: string; count: string }[]> {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));

    const qb = this.appRepo
      .createQueryBuilder("app")
      .innerJoin(
        "jobs",
        "job",
        "job.id = app.job_id AND job.deleted_at IS NULL",
      )
      .select("TO_CHAR(app.created_at, 'YYYY-MM-DD')", "date")
      .addSelect("COUNT(*)::int", "count")
      .where("app.created_at >= :since", { since });

    if (jobStatus) {
      qb.andWhere("job.status = :jobStatus", { jobStatus });
    }

    return qb
      .groupBy("date")
      .orderBy("date", "ASC")
      .getRawMany<{ date: string; count: string }>();
  }

  async countCreatedByDayForClientJobs(
    clientProfileId: string,
    days: number,
    jobStatus?: JobStatus,
  ): Promise<{ date: string; count: string }[]> {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (days - 1));

    const qb = this.appRepo
      .createQueryBuilder("app")
      .innerJoin(
        "jobs",
        "job",
        "job.id = app.job_id AND job.deleted_at IS NULL",
      )
      .select("TO_CHAR(app.created_at, 'YYYY-MM-DD')", "date")
      .addSelect("COUNT(*)::int", "count")
      .where("job.client_profile_id = :clientProfileId", { clientProfileId })
      .andWhere("app.created_at >= :since", { since });

    if (jobStatus) {
      qb.andWhere("job.status = :jobStatus", { jobStatus });
    }

    return qb
      .groupBy("date")
      .orderBy("date", "ASC")
      .getRawMany<{ date: string; count: string }>();
  }

  // =============================================
  // ANALYTICS HELPERS
  // =============================================

  /**
   * Per-talent application totals, response counts (any client action) and
   * interview counts (reached interview/offered/accepted). Optionally scoped
   * to one talent profile for the "my analytics" view.
   */
  async getTalentApplicationStats(talentProfileId?: string): Promise<
    Array<{
      talent_profile_id: string;
      total: string;
      responded: string;
      interviewed: string;
    }>
  > {
    const qb = this.appRepo
      .createQueryBuilder("app")
      .select("app.talent_profile_id", "talent_profile_id")
      .addSelect("COUNT(*)::int", "total")
      .addSelect(
        `COUNT(*) FILTER (WHERE app.status IN ('${ApplicationStatus.UNDER_REVIEW}','${ApplicationStatus.SHORTLISTED}','${ApplicationStatus.INTERVIEW}','${ApplicationStatus.OFFERED}','${ApplicationStatus.ACCEPTED}','${ApplicationStatus.REJECTED}'))::int`,
        "responded",
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE app.status IN ('${ApplicationStatus.INTERVIEW}','${ApplicationStatus.OFFERED}','${ApplicationStatus.ACCEPTED}'))::int`,
        "interviewed",
      )
      .where("app.deleted_at IS NULL");

    if (talentProfileId) {
      qb.andWhere("app.talent_profile_id = :talentProfileId", {
        talentProfileId,
      });
    }

    return qb.groupBy("app.talent_profile_id").getRawMany();
  }

  /**
   * Average days from job posting to the application being accepted.
   */
  async averageTimeToHireDays(clientProfileId: string): Promise<number | null> {
    const row = await this.appRepo.manager
      .createQueryBuilder()
      .select(
        "ROUND(AVG(EXTRACT(EPOCH FROM (ae.accepted_at - job.created_at)) / 86400)::numeric, 1)",
        "days",
      )
      .from("jobs", "job")
      .innerJoin(
        "applications",
        "app",
        "app.job_id = job.id AND app.status = :accepted AND app.deleted_at IS NULL",
        { accepted: ApplicationStatus.ACCEPTED },
      )
      .innerJoin(
        `(SELECT application_id, MIN(created_at) AS accepted_at FROM ${this.eventRepo.metadata.tableName} WHERE to_status = :accepted GROUP BY application_id)`,
        "ae",
        "ae.application_id = app.id",
        { accepted: ApplicationStatus.ACCEPTED },
      )
      .where("job.client_profile_id = :clientProfileId", { clientProfileId })
      .andWhere("job.deleted_at IS NULL")
      .getRawOne<{ days: string | null }>();

    return row?.days !== null && row?.days !== undefined
      ? Number(row.days)
      : null;
  }

  /**
   * Number of accepted (hired) applications across a client's jobs.
   */
  async countAcceptedForClientJobs(clientProfileId: string): Promise<number> {
    const row = await this.appRepo
      .createQueryBuilder("app")
      .innerJoin(
        "jobs",
        "job",
        "job.id = app.job_id AND job.deleted_at IS NULL",
      )
      .select("COUNT(*)::int", "count")
      .where("job.client_profile_id = :clientProfileId", { clientProfileId })
      .andWhere("app.status = :accepted", {
        accepted: ApplicationStatus.ACCEPTED,
      })
      .andWhere("app.deleted_at IS NULL")
      .getRawOne<{ count: string }>();

    return Number(row?.count ?? 0);
  }

  toPersistence(domain: DomainApplication): Partial<Application> {
    const props = domain.snapshot();
    return {
      job_id: props.job_id,
      talent_profile_id: props.talent_profile_id,
      status: props.status,
      applicant_name: props.applicant_name,
      applicant_email: props.applicant_email,
      applicant_phone: props.applicant_phone,
      years_of_experience: props.years_of_experience,
      cover_letter: props.cover_letter,
      proposed_rate:
        props.proposed_rate != null ? String(props.proposed_rate) : undefined,
      currency: props.currency,
      client_note: props.client_note,
      rejection_reason: props.rejection_reason,
    };
  }

  async createFromDomain(
    domain: DomainApplication,
  ): Promise<DomainApplication> {
    const entity = await this.create(this.toPersistence(domain));
    return this.toDomain(entity);
  }

  async save(domain: DomainApplication): Promise<DomainApplication> {
    const props = domain.snapshot();
    const entity = await this.appRepo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("DomainApplication not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.appRepo.save(entity);
    return this.toDomain(saved);
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.appRepo.softDelete({ id });
    return (result.affected || 0) > 0;
  }

  toDomain(entity: Application): DomainApplication {
    return DomainApplication.fromPersistence({
      id: entity.id,
      job_id: entity.job_id,
      talent_profile_id: entity.talent_profile_id,
      status: entity.status,
      applicant_name: entity.applicant_name,
      applicant_email: entity.applicant_email,
      applicant_phone: entity.applicant_phone,
      years_of_experience: entity.years_of_experience,
      cover_letter: entity.cover_letter,
      proposed_rate:
        entity.proposed_rate != null ? Number(entity.proposed_rate) : undefined,
      currency: entity.currency,
      client_note: entity.client_note,
      rejection_reason: entity.rejection_reason,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }

  async addEvent(input: {
    applicationId: string;
    fromStatus?: string;
    toStatus: string;
    actorId?: string;
    actorRole?: string;
    note?: string;
  }): Promise<DomainApplicationEvent> {
    const entity = await this.eventRepo.save(
      this.eventRepo.create({
        application_id: input.applicationId,
        from_status: input.fromStatus,
        to_status: input.toStatus,
        actor_id: input.actorId,
        actor_role: input.actorRole,
        note: input.note,
      }),
    );
    return this.toDomainEvent(entity);
  }

  async findEventsByApplicationId(
    applicationId: string,
  ): Promise<DomainApplicationEvent[]> {
    const entities = await this.eventRepo.find({
      where: { application_id: applicationId },
      order: { created_at: "ASC" },
    });
    return entities.map(e => this.toDomainEvent(e));
  }

  async findEventsByApplicationIds(
    applicationIds: string[],
  ): Promise<DomainApplicationEvent[]> {
    if (applicationIds.length === 0) return [];
    const entities = await this.eventRepo
      .createQueryBuilder("event")
      .where("event.application_id IN (:...applicationIds)", {
        applicationIds,
      })
      .orderBy("event.created_at", "ASC")
      .getMany();
    return entities.map(e => this.toDomainEvent(e));
  }

  private toDomainEvent(entity: ApplicationEvent): DomainApplicationEvent {
    return DomainApplicationEvent.fromPersistence({
      id: entity.id,
      application_id: entity.application_id,
      from_status: entity.from_status,
      to_status: entity.to_status,
      actor_id: entity.actor_id,
      actor_role: entity.actor_role,
      note: entity.note,
      created_at: entity.created_at,
    });
  }
}
