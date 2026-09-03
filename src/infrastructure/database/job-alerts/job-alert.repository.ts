import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { JobAlert } from "./job-alert.entity";
import { TypeOrmBaseRepository } from "../base";
import { JobAlert as DomainJobAlert } from "@/domain/job-alerts/entities/job-alert.entity";

@Injectable()
export class JobAlertRepository extends TypeOrmBaseRepository<JobAlert> {
  constructor(
    @InjectRepository(JobAlert)
    private readonly alertRepo: Repository<JobAlert>,
  ) {
    super(alertRepo);
  }

  async createFromDomain(domain: DomainJobAlert): Promise<DomainJobAlert> {
    const entity = await this.create(this.toPersistence(domain));
    return this.toDomain(entity);
  }

  async findByUserId(userId: string): Promise<DomainJobAlert[]> {
    const entities = await this.alertRepo
      .createQueryBuilder("ja")
      .where("ja.user_id = :userId", { userId })
      .andWhere("ja.deleted_at IS NULL")
      .orderBy("ja.created_at", "DESC")
      .getMany();
    return entities.map(entity => this.toDomain(entity));
  }

  async findByIdAndUser(
    id: string,
    userId: string,
  ): Promise<DomainJobAlert | null> {
    const entity = await this.alertRepo.findOne({
      where: { id, user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findActiveAlerts(): Promise<DomainJobAlert[]> {
    const entities = await this.alertRepo
      .createQueryBuilder("ja")
      .where("ja.active = :active", { active: true })
      .andWhere("ja.deleted_at IS NULL")
      .getMany();
    return entities.map(entity => this.toDomain(entity));
  }

  async saveDomain(domain: DomainJobAlert): Promise<DomainJobAlert> {
    const entity = await this.alertRepo.save(this.toPersistence(domain));
    return this.toDomain(entity);
  }

  toPersistence(domain: DomainJobAlert): Partial<JobAlert> {
    const props = domain.snapshot();
    return {
      id: props.id,
      user_id: props.user_id,
      role: props.role ?? null,
      location: props.location ?? null,
      country: props.country ?? null,
      salary_min: props.salary_min ?? null,
      currency: props.currency ?? null,
      skills: props.skills,
      active: props.active,
    };
  }

  toDomain(entity: JobAlert): DomainJobAlert {
    return DomainJobAlert.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      role: entity.role ?? null,
      location: entity.location ?? null,
      country: entity.country ?? null,
      salary_min: entity.salary_min ?? null,
      currency: entity.currency ?? null,
      skills: Array.isArray(entity.skills) ? entity.skills : [],
      active: entity.active,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
