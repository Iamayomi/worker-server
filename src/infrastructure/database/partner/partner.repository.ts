import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PartnerEntity } from "./partner.entity";
import { Partner } from "@/domain/partner/entities/partner.entity";
import { TypeOrmBaseRepository } from "../base";
import { PartnerType } from "@/common";

@Injectable()
export class PartnerRepository extends TypeOrmBaseRepository<PartnerEntity> {
  constructor(
    @InjectRepository(PartnerEntity)
    private readonly partnerRepository: Repository<PartnerEntity>,
  ) {
    super(partnerRepository);
  }

  async findByUserId(userId: string): Promise<Partner | null> {
    const entity = await this.partnerRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByIdDomain(id: string): Promise<Partner | null> {
    const entity = await this.partnerRepository.findOne({
      where: { id },
    });
    return entity ? this.toDomain(entity) : null;
  }

  toPersistence(domain: Partner): Partial<PartnerEntity> {
    const props = domain.snapshot();
    return {
      user_id: props.user_id,
      organization_name: props.organization_name,
      partner_type: props.partner_type,
      website: props.website,
      country: props.country,
      description: props.description,
      logo_url: props.logo_url,
      contact_first_name: props.contact_first_name,
      contact_last_name: props.contact_last_name,
      phone: props.phone,
    };
  }

  async save(profile: Partner): Promise<Partner> {
    const props = profile.snapshot();
    const entity = await this.partnerRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Partner not found");
    Object.assign(entity, this.toPersistence(profile));
    const saved = await this.partnerRepository.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: PartnerEntity): Partner {
    return Partner.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      organization_name: entity.organization_name,
      partner_type: entity.partner_type as PartnerType,
      website: entity.website,
      country: entity.country,
      description: entity.description,
      logo_url: entity.logo_url,
      contact_first_name: entity.contact_first_name,
      contact_last_name: entity.contact_last_name,
      phone: entity.phone,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
