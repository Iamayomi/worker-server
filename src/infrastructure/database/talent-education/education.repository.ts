import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Education } from "./education.entity";
import { TypeOrmBaseRepository } from "../base";
import { Education as DomainEducation } from "@/domain/talent-education/entities/education.entity";

@Injectable()
export class EducationRepository extends TypeOrmBaseRepository<Education> {
  constructor(
    @InjectRepository(Education)
    private readonly eduRepo: Repository<Education>,
  ) {
    super(eduRepo);
  }

  async listByTalentProfile(talentProfileId: string): Promise<Education[]> {
    return this.eduRepo
      .createQueryBuilder("e")
      .where("e.talent_profile_id = :talentProfileId", { talentProfileId })
      .andWhere("e.deleted_at IS NULL")
      .orderBy("e.start_date", "DESC")
      .getMany();
  }

  toPersistence(domain: DomainEducation): Partial<Education> {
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

  toDomain(entity: Education): DomainEducation {
    return DomainEducation.fromPersistence({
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
