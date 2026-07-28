import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ClientProfileEntity } from "./client-profile.entity";
import { ClientProfile } from "@/domain/client-profile/entities/client-profile.entity";
import { TypeOrmBaseRepository } from "../base";
import { VerificationStatus } from "@/common";

@Injectable()
export class ClientProfileRepository extends TypeOrmBaseRepository<ClientProfileEntity> {
  constructor(
    @InjectRepository(ClientProfileEntity)
    private readonly clientProfileRepository: Repository<ClientProfileEntity>,
  ) {
    super(clientProfileRepository);
  }

  async findByUserId(userId: string): Promise<ClientProfile | null> {
    const entity = await this.clientProfileRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByIdDomain(id: string): Promise<ClientProfile | null> {
    const entity = await this.clientProfileRepository.findOne({
      where: { id },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async save(profile: ClientProfile): Promise<ClientProfile> {
    const props = profile.snapshot();
    const entity = await this.clientProfileRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("ClientProfile not found");
    Object.assign(entity, {
      company_name: props.company_name,
      industry: props.industry,
      company_size: props.company_size,
      website: props.website,
      country: props.country,
      company_description: props.company_description,
      logo_url: props.logo_url,
      contact_first_name: props.contact_first_name,
      contact_last_name: props.contact_last_name,
      phone: props.phone,
      verification_status: props.verification_status,
    });
    const saved = await this.clientProfileRepository.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: ClientProfileEntity): ClientProfile {
    return ClientProfile.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      company_name: entity.company_name,
      industry: entity.industry,
      company_size: entity.company_size,
      website: entity.website,
      country: entity.country,
      company_description: entity.company_description,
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
