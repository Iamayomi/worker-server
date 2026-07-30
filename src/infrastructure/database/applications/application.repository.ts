import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, MoreThanOrEqual } from "typeorm";
import { ApplicationEntity } from "./application.entity";
import { Application } from "@/domain/applications/entities/application.entity";
import { TypeOrmBaseRepository } from "../base";
import { Currency } from "@/common";

@Injectable()
export class ApplicationRepository extends TypeOrmBaseRepository<ApplicationEntity> {
  constructor(
    @InjectRepository(ApplicationEntity)
    private readonly repo: Repository<ApplicationEntity>,
  ) {
    super(repo);
  }

  async findByJobId(jobId: string): Promise<Application[]> {
    const entities = await this.repo.find({
      where: { job_id: jobId },
      order: { created_at: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  async countByJobId(jobId: string): Promise<number> {
    return this.repo.count({
      where: { job_id: jobId },
    });
  }

  async countByJobIdSince(jobId: string, since: Date): Promise<number> {
    return this.repo.count({
      where: { job_id: jobId, created_at: MoreThanOrEqual(since) },
    });
  }

  async findByJobIdSerialized(
    jobId: string,
  ): Promise<ReturnType<Application["toJSON"]>[]> {
    const apps = await this.findByJobId(jobId);
    return apps.map(a => a.toJSON());
  }

  async findByTalentId(profileId: string): Promise<Application[]> {
    const entities = await this.repo.find({
      where: { talent_id: profileId },
      order: { created_at: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  async findByTalentIdSerialized(
    profileId: string,
  ): Promise<ReturnType<Application["toJSON"]>[]> {
    const apps = await this.findByTalentId(profileId);
    return apps.map(a => a.toJSON());
  }

  async countByJobIds(jobIds: string[]): Promise<number> {
    if (jobIds.length === 0) return 0;
    const result = await this.repo
      .createQueryBuilder("a")
      .select("COUNT(a.id)", "total")
      .where("a.job_id IN (:...jobIds)", { jobIds })
      .getRawOne();
    return Number(result?.total ?? 0);
  }

  async countByJobIdsSince(jobIds: string[], since: Date): Promise<number> {
    if (jobIds.length === 0) return 0;
    const result = await this.repo
      .createQueryBuilder("a")
      .select("COUNT(a.id)", "total")
      .where("a.job_id IN (:...jobIds)", { jobIds })
      .andWhere("a.created_at >= :since", { since })
      .getRawOne();
    return Number(result?.total ?? 0);
  }

  async findByIdDomain(id: string): Promise<Application | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  toPersistence(domain: Application): Partial<ApplicationEntity> {
    const props = domain.snapshot();
    return {
      job_id: props.job_id,
      talent_id: props.talent_id,
      status: props.status,
      cover_letter: props.cover_letter,
      proposed_rate: props.proposed_rate,
      currency: props.currency,
    };
  }

  async save(domain: Application): Promise<Application> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Application not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: ApplicationEntity): Application {
    return Application.fromPersistence({
      id: entity.id,
      job_id: entity.job_id,
      talent_id: entity.talent_id,
      status: entity.status,
      cover_letter: entity.cover_letter,
      proposed_rate: entity.proposed_rate,
      currency: entity.currency as Currency,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
