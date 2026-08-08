import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EducationEntity } from "./education.entity";
import { TypeOrmBaseRepository } from "../base";
import { Education } from "@/domain/talent-education/entities/education.entity";

@Injectable()
export class EducationRepository extends TypeOrmBaseRepository<EducationEntity> {
  constructor(
    @InjectRepository(EducationEntity)
    private readonly eduRepo: Repository<EducationEntity>,
  ) {
    super(eduRepo);
  }

  async listByTalentProfile(
    talentProfileId: string,
  ): Promise<EducationEntity[]> {
    return this.eduRepo
      .createQueryBuilder("e")
      .where("e.talent_profile_id = :talentProfileId", { talentProfileId })
      .andWhere("e.deleted_at IS NULL")
      .orderBy("e.start_date", "DESC")
      .getMany();
  }

  toPersistence(domain: Education): Partial<EducationEntity> {
    const props = domain.snapshot();
    return {
      talent_profile_id: props.talent_id,
      institution: props.institution,
      degree: props.degree,
      field_of_study: props.field_of_study,
      start_date: props.start_date,
      end_date: props.end_date ?? null,
      is_current: props.is_current,
      grade: props.grade,
      description: props.description,
    };
  }

  toDomain(entity: EducationEntity): Education {
    return Education.fromPersistence({
      id: entity.id,
      talent_id: entity.talent_profile_id,
      institution: entity.institution,
      degree: entity.degree,
      field_of_study: entity.field_of_study ?? undefined,
      start_date: entity.start_date,
      end_date: entity.end_date ?? undefined,
      is_current: entity.is_current,
      grade: entity.grade ?? undefined,
      description: entity.description ?? undefined,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
