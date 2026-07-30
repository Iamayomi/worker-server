import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ResumeEntity } from "./resume.entity";
import { Resume } from "@/domain/talent-resume/entities/resume.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class ResumeRepository extends TypeOrmBaseRepository<ResumeEntity> {
  constructor(
    @InjectRepository(ResumeEntity)
    private readonly repo: Repository<ResumeEntity>,
  ) {
    super(repo);
  }

  async findByTalentId(profileId: string): Promise<ResumeEntity[]> {
    return this.repo.find({
      where: { talent_id: profileId },
      order: { created_at: "DESC" },
    });
  }

  async findByTalentIdSerialized(profileId: string): Promise<ReturnType<Resume["toJSON"]>[]> {
    const entities = await this.findByTalentId(profileId);
    return entities.map(e => this.toDomain(e).toJSON());
  }

  async findAll(): Promise<ResumeEntity[]> {
    return this.repo.find({
      order: { created_at: "DESC" },
    });
  }

  async findAllSerialized(): Promise<ReturnType<Resume["toJSON"]>[]> {
    const entities = await this.findAll();
    return entities.map(e => this.toDomain(e).toJSON());
  }

  async countByTalentId(profileId: string): Promise<number> {
    return this.repo.count({ where: { talent_id: profileId } });
  }

  async findByIdDomain(id: string): Promise<Resume | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  async clearPrimary(profileId: string): Promise<void> {
    await this.repo.update({ talent_id: profileId }, { is_primary: false });
  }

  async setPrimary(id: string): Promise<void> {
    await this.update(id, { is_primary: true });
  }

  toPersistence(domain: Resume): Partial<ResumeEntity> {
    const props = domain.snapshot();
    return {
      talent_id: props.talent_id,
      name: props.name,
      file_url: props.file_url,
      file_type: props.file_type,
      is_primary: props.is_primary,
    };
  }

  async save(domain: Resume): Promise<Resume> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Resume not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: ResumeEntity): Resume {
    return Resume.fromPersistence({
      id: entity.id,
      talent_id: entity.talent_id,
      name: entity.name,
      file_url: entity.file_url,
      file_type: entity.file_type,
      is_primary: entity.is_primary,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
