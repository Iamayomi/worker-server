import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PartnerProfileEntity } from "./partner-profile.entity";
import { PartnerProfile } from "@/domain/partner-profile/entities/partner-profile.entity";
import { TypeOrmBaseRepository } from "../base";
import { PartnerType, VerificationStatus } from "@/common";

@Injectable()
export class PartnerProfileRepository extends TypeOrmBaseRepository<PartnerProfileEntity> {
  constructor(
    @InjectRepository(PartnerProfileEntity)
    private readonly partnerProfileRepository: Repository<PartnerProfileEntity>,
  ) {
    super(partnerProfileRepository);
  }

  async findByUserId(userId: string): Promise<PartnerProfile | null> {
    const entity = await this.partnerProfileRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByIdDomain(id: string): Promise<PartnerProfile | null> {
    const entity = await this.partnerProfileRepository.findOne({
      where: { id },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async save(profile: PartnerProfile): Promise<PartnerProfile> {
    const props = profile.snapshot();
    const entity = await this.partnerProfileRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("PartnerProfile not found");
    Object.assign(entity, {
      organization_name: props.organization_name,
      partner_type: props.partner_type,
      website: props.website,
      country: props.country,
      description: props.description,
      logo_url: props.logo_url,
      contact_first_name: props.contact_first_name,
      contact_last_name: props.contact_last_name,
      phone: props.phone,
      verification_status: props.verification_status,
    });
    const saved = await this.partnerProfileRepository.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: PartnerProfileEntity): PartnerProfile {
    return PartnerProfile.fromPersistence({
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
      verification_status: entity.verification_status as VerificationStatus,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
