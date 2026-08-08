import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WorkExperienceEntity } from "./work-experience.entity";
import { TypeOrmBaseRepository } from "../base";
import { WorkExperience } from "@/domain/talent-experience/entities/work-experience.entity";

@Injectable()
export class WorkExperienceRepository extends TypeOrmBaseRepository<WorkExperienceEntity> {
  constructor(
    @InjectRepository(WorkExperienceEntity)
    private readonly workRepo: Repository<WorkExperienceEntity>,
  ) {
    super(workRepo);
  }

  async listByTalentProfile(
    talentProfileId: string,
  ): Promise<WorkExperienceEntity[]> {
    return this.workRepo
      .createQueryBuilder("we")
      .where("we.talent_profile_id = :talentProfileId", { talentProfileId })
      .andWhere("we.deleted_at IS NULL")
      .orderBy("we.start_date", "DESC")
      .getMany();
  }

  toPersistence(domain: WorkExperience): Partial<WorkExperienceEntity> {
    const props = domain.snapshot();
    return {
      talent_profile_id: props.talent_id,
      company_name: props.company_name,
      role: props.role,
      description: props.description,
      start_date: props.start_date,
      end_date: props.end_date ?? null,
      is_current: props.is_current,
    };
  }

  toDomain(entity: WorkExperienceEntity): WorkExperience {
    return WorkExperience.fromPersistence({
      id: entity.id,
      talent_id: entity.talent_profile_id,
      company_name: entity.company_name,
      role: entity.role,
      description: entity.description ?? undefined,
      start_date: entity.start_date,
      end_date: entity.end_date ?? undefined,
      is_current: entity.is_current,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
