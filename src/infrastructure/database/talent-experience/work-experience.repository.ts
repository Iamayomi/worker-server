import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WorkExperienceEntity } from "./work-experience.entity";
import { WorkExperience } from "@/domain/talent-experience/entities/work-experience.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class WorkExperienceRepository extends TypeOrmBaseRepository<WorkExperienceEntity> {
  constructor(
    @InjectRepository(WorkExperienceEntity)
    private readonly repo: Repository<WorkExperienceEntity>,
  ) {
    super(repo);
  }

  async findByTalentId(profileId: string): Promise<WorkExperienceEntity[]> {
    return this.repo.find({
      where: { talent_id: profileId },
      order: { start_date: "DESC" },
    });
  }

  async findByTalentIdSerialized(profileId: string): Promise<ReturnType<WorkExperience["toJSON"]>[]> {
    const entities = await this.findByTalentId(profileId);
    return entities.map(e => this.toDomain(e).toJSON());
  }

  async findByIdDomain(id: string): Promise<WorkExperience | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  toPersistence(domain: WorkExperience): Partial<WorkExperienceEntity> {
    const props = domain.snapshot();
    return {
      talent_id: props.talent_id,
      company_name: props.company_name,
      role: props.role,
      description: props.description,
      start_date: props.start_date,
      end_date: props.end_date,
      is_current: props.is_current,
    };
  }

  async save(domain: WorkExperience): Promise<WorkExperience> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("WorkExperience not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: WorkExperienceEntity): WorkExperience {
    return WorkExperience.fromPersistence({
      id: entity.id,
      talent_id: entity.talent_id,
      company_name: entity.company_name,
      role: entity.role,
      description: entity.description,
      start_date: entity.start_date,
      end_date: entity.end_date,
      is_current: entity.is_current,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
