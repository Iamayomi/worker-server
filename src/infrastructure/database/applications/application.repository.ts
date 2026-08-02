import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ApplicationEntity } from "./application.entity";
import { ApplicationEventEntity } from "./application-event.entity";
import { Application } from "@/domain/applications/entities/application.entity";
import { ApplicationEvent } from "@/domain/applications/entities/application-event.entity";
import { TypeOrmBaseRepository } from "../base";
import { ApplicationStatus, JobStatus } from "@/common";

export interface ApplicationSearchParams {
  jobId?: string;
  talentProfileId?: string;
  status?: ApplicationStatus;
  page: number;
  limit: number;
}

@Injectable()
export class ApplicationRepository extends TypeOrmBaseRepository<ApplicationEntity> {
  constructor(
    @InjectRepository(ApplicationEntity)
    private readonly appRepo: Repository<ApplicationEntity>,
    @InjectRepository(ApplicationEventEntity)
    private readonly eventRepo: Repository<ApplicationEventEntity>,
  ) {
    super(appRepo);
  }

  async findByIdDomain(id: string): Promise<Application | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  async findByJobAndTalent(
    jobId: string,
    talentProfileId: string,
  ): Promise<Application | null> {
    const entity = await this.appRepo.findOne({
      where: { job_id: jobId, talent_profile_id: talentProfileId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findEntitiesByJobId(jobId: string): Promise<ApplicationEntity[]> {
    return this.appRepo.find({
      where: { job_id: jobId },
      order: { created_at: "DESC" },
    });
  }

  async search(
    params: ApplicationSearchParams,
  ): Promise<{ items: ApplicationEntity[]; total: number }> {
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

  async countByJobId(jobId: string): Promise<number> {
    return this.appRepo.count({ where: { job_id: jobId } });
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

  toPersistence(domain: Application): Partial<ApplicationEntity> {
    const props = domain.snapshot();
    return {
      job_id: props.job_id,
      talent_profile_id: props.talent_profile_id,
      status: props.status,
      cover_letter: props.cover_letter,
      proposed_rate:
        props.proposed_rate != null ? String(props.proposed_rate) : undefined,
      currency: props.currency,
      client_note: props.client_note,
      rejection_reason: props.rejection_reason,
    };
  }

  async createFromDomain(domain: Application): Promise<Application> {
    const entity = await this.create(this.toPersistence(domain));
    return this.toDomain(entity);
  }

  async save(domain: Application): Promise<Application> {
    const props = domain.snapshot();
    const entity = await this.appRepo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Application not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.appRepo.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: ApplicationEntity): Application {
    return Application.fromPersistence({
      id: entity.id,
      job_id: entity.job_id,
      talent_profile_id: entity.talent_profile_id,
      status: entity.status,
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
  }): Promise<ApplicationEvent> {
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
  ): Promise<ApplicationEvent[]> {
    const entities = await this.eventRepo.find({
      where: { application_id: applicationId },
      order: { created_at: "ASC" },
    });
    return entities.map(e => this.toDomainEvent(e));
  }

  async findEventsByApplicationIds(
    applicationIds: string[],
  ): Promise<ApplicationEvent[]> {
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

  private toDomainEvent(entity: ApplicationEventEntity): ApplicationEvent {
    return ApplicationEvent.fromPersistence({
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
