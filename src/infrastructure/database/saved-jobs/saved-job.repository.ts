import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { SavedJob } from "./saved-job.entity";
import { TypeOrmBaseRepository } from "../base";
import { SavedJob as DomainSavedJob } from "@/domain/saved-jobs/entities/saved-job.entity";

@Injectable()
export class SavedJobRepository extends TypeOrmBaseRepository<SavedJob> {
  constructor(
    @InjectRepository(SavedJob)
    private readonly savedRepo: Repository<SavedJob>,
  ) {
    super(savedRepo);
  }

  async findByTalentAndJob(
    talentProfileId: string,
    jobId: string,
  ): Promise<DomainSavedJob | null> {
    const entity = await this.savedRepo.findOne({
      where: { talent_profile_id: talentProfileId, job_id: jobId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async createFromDomain(domain: DomainSavedJob): Promise<DomainSavedJob> {
    const entity = await this.create(this.toPersistence(domain));
    return this.toDomain(entity);
  }

  async hardDeleteByTalentAndJob(
    talentProfileId: string,
    jobId: string,
  ): Promise<boolean> {
    const result = await this.savedRepo.delete({
      talent_profile_id: talentProfileId,
      job_id: jobId,
    });
    return (result.affected || 0) > 0;
  }

  async findByTalent(
    talentProfileId: string,
    page: number,
    limit: number,
  ): Promise<{ items: SavedJob[]; total: number }> {
    const qb = this.savedRepo
      .createQueryBuilder("sj")
      .where("sj.talent_profile_id = :talentProfileId", { talentProfileId })
      .andWhere("sj.deleted_at IS NULL")
      .orderBy("sj.created_at", "DESC");

    const total = await qb.clone().getCount();
    const items = await qb
      .offset((page - 1) * limit)
      .limit(limit)
      .getMany();

    return { items, total };
  }

  async findJobIdsByTalent(talentProfileId: string): Promise<string[]> {
    const rows = await this.savedRepo
      .createQueryBuilder("sj")
      .select("sj.job_id", "jobId")
      .where("sj.talent_profile_id = :talentProfileId", { talentProfileId })
      .andWhere("sj.deleted_at IS NULL")
      .orderBy("sj.created_at", "DESC")
      .getRawMany();
    return rows.map(row => row.jobId);
  }

  toPersistence(domain: DomainSavedJob): Partial<SavedJob> {
    const props = domain.snapshot();
    return {
      talent_profile_id: props.talent_profile_id,
      job_id: props.job_id,
    };
  }

  toDomain(entity: SavedJob): DomainSavedJob {
    return DomainSavedJob.fromPersistence({
      id: entity.id,
      talent_profile_id: entity.talent_profile_id,
      job_id: entity.job_id,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
