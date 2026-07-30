import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EducationEntity } from "./education.entity";
import { Education } from "@/domain/talent-edu/entities/education.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class EducationRepository extends TypeOrmBaseRepository<EducationEntity> {
  constructor(
    @InjectRepository(EducationEntity)
    private readonly repo: Repository<EducationEntity>,
  ) {
    super(repo);
  }

  async findByTalentId(profileId: string): Promise<EducationEntity[]> {
    return this.repo.find({
      where: { talent_id: profileId },
      order: { start_date: "DESC" },
    });
  }

  async findByTalentIdSerialized(profileId: string): Promise<ReturnType<Education["toJSON"]>[]> {
    const entities = await this.findByTalentId(profileId);
    return entities.map(e => this.toDomain(e).toJSON());
  }

  async findByIdDomain(id: string): Promise<Education | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  toPersistence(domain: Education): Partial<EducationEntity> {
    const props = domain.snapshot();
    return {
      talent_id: props.talent_id,
      institution: props.institution,
      degree: props.degree,
      field_of_study: props.field_of_study,
      start_date: props.start_date,
      end_date: props.end_date,
      is_current: props.is_current,
      grade: props.grade,
      description: props.description,
    };
  }

  async save(domain: Education): Promise<Education> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Education not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: EducationEntity): Education {
    return Education.fromPersistence({
      id: entity.id,
      talent_id: entity.talent_id,
      institution: entity.institution,
      degree: entity.degree,
      field_of_study: entity.field_of_study,
      start_date: entity.start_date,
      end_date: entity.end_date,
      is_current: entity.is_current,
      grade: entity.grade,
      description: entity.description,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
