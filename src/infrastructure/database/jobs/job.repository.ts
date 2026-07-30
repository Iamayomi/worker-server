import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { JobEntity } from "./job.entity";
import { Job } from "@/domain/jobs/entities/job.entity";
import { TypeOrmBaseRepository } from "../base";
import { JobStatus, Currency } from "@/common";

@Injectable()
export class JobRepository extends TypeOrmBaseRepository<JobEntity> {
  constructor(
    @InjectRepository(JobEntity)
    private readonly repo: Repository<JobEntity>,
  ) {
    super(repo);
  }

  async findByClientId(profileId: string): Promise<JobEntity[]> {
    return this.repo.find({
      where: { client_id: profileId },
      order: { created_at: "DESC" },
    });
  }

  async countByClientId(clientId: string): Promise<number> {
    return this.repo.count({
      where: { client_id: clientId },
    });
  }

  async countByClientIdAndStatus(
    clientId: string,
    status: JobStatus,
  ): Promise<number> {
    return this.repo.count({
      where: { client_id: clientId, status },
    });
  }

  async findIdsByClientId(clientId: string): Promise<string[]> {
    const result = await this.repo
      .createQueryBuilder("job")
      .select("ARRAY_AGG(job.id)", "ids")
      .where("job.client_id = :clientId", { clientId })
      .getRawOne();

    return result?.ids ?? [];
  }

  async findPublishedSerialized(
    page: number = 1,
    limit: number = 20,
  ): Promise<{ items: ReturnType<Job["toJSON"]>[]; total: number }> {
    const baseQuery = this.repo
      .createQueryBuilder("job")
      .where("job.status = :status", { status: JobStatus.PUBLISHED });

    const total = await baseQuery.clone().getCount();

    const rows = await baseQuery
      .select("job.id", "id")
      .addSelect("job.client_id", "clientId")
      .addSelect("job.title", "title")
      .addSelect("job.description", "description")
      .addSelect("job.employment_type", "employmentType")
      .addSelect("job.work_preference", "workPreference")
      .addSelect("job.location", "location")
      .addSelect("job.salary_min", "salaryMin")
      .addSelect("job.salary_max", "salaryMax")
      .addSelect("job.currency", "currency")
      .addSelect("job.skills_required", "skillsRequired")
      .addSelect("job.experience_required", "experienceRequired")
      .addSelect("job.status", "status")
      .addSelect("job.expires_at", "expiresAt")
      .addSelect("job.created_at", "createdAt")
      .addSelect("job.updated_at", "updatedAt")
      .orderBy("job.created_at", "DESC")
      .skip((page - 1) * limit)
      .take(limit)
      .getRawMany();

    return { items: rows as any, total };
  }

  async findPublishedBySkillsSerialized(
    skills: string[],
    limit: number = 20,
    page: number = 1,
  ): Promise<{ items: ReturnType<Job["toJSON"]>[]; total: number }> {
    const baseQuery = this.repo
      .createQueryBuilder("job")
      .where("job.status = :status", { status: JobStatus.PUBLISHED })
      .andWhere("job.expires_at > NOW()");

    baseQuery.andWhere(
      `string_to_array(job.skills_required, ',') && :skills::text[]`,
      { skills },
    );

    const total = await baseQuery.clone().getCount();

    const rows = await baseQuery
      .select("job.id", "id")
      .addSelect("job.client_id", "clientId")
      .addSelect("job.title", "title")
      .addSelect("job.description", "description")
      .addSelect("job.employment_type", "employmentType")
      .addSelect("job.work_preference", "workPreference")
      .addSelect("job.location", "location")
      .addSelect("job.salary_min", "salaryMin")
      .addSelect("job.salary_max", "salaryMax")
      .addSelect("job.currency", "currency")
      .addSelect("job.skills_required", "skillsRequired")
      .addSelect("job.experience_required", "experienceRequired")
      .addSelect("job.status", "status")
      .addSelect("job.expires_at", "expiresAt")
      .addSelect("job.created_at", "createdAt")
      .addSelect("job.updated_at", "updatedAt")
      .orderBy("job.created_at", "DESC")
      .skip((page - 1) * limit)
      .take(limit)
      .getRawMany();

    return { items: rows as any, total };
  }

  async findByIdDomain(id: string): Promise<Job | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  toPersistence(domain: Job): Partial<JobEntity> {
    const props = domain.snapshot();
    return {
      client_id: props.client_id,
      title: props.title,
      description: props.description,
      employment_type: props.employment_type,
      work_preference: props.work_preference,
      location: props.location,
      salary_min: props.salary_min,
      salary_max: props.salary_max,
      currency: props.currency,
      skills_required: props.skills_required,
      experience_required: props.experience_required,
      status: props.status,
      expires_at: props.expires_at,
    };
  }

  async save(domain: Job): Promise<Job> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Job not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: JobEntity): Job {
    return Job.fromPersistence({
      id: entity.id,
      client_id: entity.client_id,
      title: entity.title,
      description: entity.description,
      employment_type: entity.employment_type,
      work_preference: entity.work_preference,
      location: entity.location,
      salary_min: entity.salary_min,
      salary_max: entity.salary_max,
      currency: entity.currency as Currency,
      skills_required: entity.skills_required,
      experience_required: entity.experience_required,
      status: entity.status,
      expires_at: entity.expires_at,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
