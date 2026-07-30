import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CertificationEntity } from "./certification.entity";
import { Certification } from "@/domain/talent-cert/entities/certification.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class CertificationRepository extends TypeOrmBaseRepository<CertificationEntity> {
  constructor(
    @InjectRepository(CertificationEntity)
    private readonly repo: Repository<CertificationEntity>,
  ) {
    super(repo);
  }

  async findByTalentId(profileId: string): Promise<CertificationEntity[]> {
    return this.repo.find({
      where: { talent_id: profileId },
      order: { issue_date: "DESC" },
    });
  }

  async findByTalentIdSerialized(profileId: string): Promise<ReturnType<Certification["toJSON"]>[]> {
    const entities = await this.findByTalentId(profileId);
    return entities.map(e => this.toDomain(e).toJSON());
  }

  async findByIdDomain(id: string): Promise<Certification | null> {
    const entity = await this.findById(id);
    return entity ? this.toDomain(entity) : null;
  }

  toPersistence(domain: Certification): Partial<CertificationEntity> {
    const props = domain.snapshot();
    return {
      talent_id: props.talent_id,
      name: props.name,
      issuer: props.issuer,
      issue_date: props.issue_date,
      expiry_date: props.expiry_date,
      credential_url: props.credential_url,
      credential_id: props.credential_id,
      description: props.description,
    };
  }

  async save(domain: Certification): Promise<Certification> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Certification not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: CertificationEntity): Certification {
    return Certification.fromPersistence({
      id: entity.id,
      talent_id: entity.talent_id,
      name: entity.name,
      issuer: entity.issuer,
      issue_date: entity.issue_date,
      expiry_date: entity.expiry_date,
      credential_url: entity.credential_url,
      credential_id: entity.credential_id,
      description: entity.description,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
