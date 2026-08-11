import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Certification } from "./certification.entity";
import { TypeOrmBaseRepository } from "../base";
import { Certification as DomainCertification } from "@/domain/talent-cert/entities/certification.entity";

@Injectable()
export class CertificationRepository extends TypeOrmBaseRepository<Certification> {
  constructor(
    @InjectRepository(Certification)
    private readonly certRepo: Repository<Certification>,
  ) {
    super(certRepo);
  }

  async listByTalentProfile(talentProfileId: string): Promise<Certification[]> {
    return this.certRepo
      .createQueryBuilder("c")
      .where("c.talent_profile_id = :talentProfileId", { talentProfileId })
      .andWhere("c.deleted_at IS NULL")
      .orderBy("c.issue_date", "DESC")
      .getMany();
  }

  toPersistence(domain: DomainCertification): Partial<Certification> {
    const props = domain.snapshot();
    return {
      talent_profile_id: props.talent_id,
      name: props.name,
      issuer: props.issuer,
      issue_date: props.issue_date,
      expiry_date: props.expiry_date ?? null,
      credential_url: props.credential_url,
      credential_id: props.credential_id,
      description: props.description,
    };
  }

  toDomain(entity: Certification): DomainCertification {
    return DomainCertification.fromPersistence({
      id: entity.id,
      talent_id: entity.talent_profile_id,
      name: entity.name,
      issuer: entity.issuer,
      issue_date: entity.issue_date,
      expiry_date: entity.expiry_date ?? undefined,
      credential_url: entity.credential_url ?? undefined,
      credential_id: entity.credential_id ?? undefined,
      description: entity.description ?? undefined,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
