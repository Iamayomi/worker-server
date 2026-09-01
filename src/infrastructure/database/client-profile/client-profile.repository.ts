import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { ClientProfile } from "./client-profile.entity";
import { ClientProfile as DomainClientProfile } from "@/domain/client-profile/entities/client-profile.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class ClientProfileRepository extends TypeOrmBaseRepository<ClientProfile> {
  constructor(
    @InjectRepository(ClientProfile)
    private readonly clientProfileRepository: Repository<ClientProfile>,
  ) {
    super(clientProfileRepository);
  }

  toPersistence(domain: DomainClientProfile): Partial<ClientProfile> {
    const props = domain.snapshot();
    return {
      user_id: props.user_id,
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
    };
  }

  async findByUserId(userId: string): Promise<DomainClientProfile | null> {
    const entity = await this.clientProfileRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByUserIds(userIds: string[]): Promise<DomainClientProfile[]> {
    if (userIds.length === 0) return [];
    const entities = await this.clientProfileRepository.find({
      where: { user_id: In(userIds) },
    });
    return entities.map(entity => this.toDomain(entity));
  }

  async findByIdDomain(id: string): Promise<DomainClientProfile | null> {
    const entity = await this.clientProfileRepository.findOne({
      where: { id },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByIds(ids: string[]): Promise<ClientProfile[]> {
    if (ids.length === 0) return [];
    return this.clientProfileRepository.find({
      where: { id: In(ids) },
    });
  }

  async searchByCompanyName(
    query: string,
    limit: number,
  ): Promise<DomainClientProfile[]> {
    const entities = await this.clientProfileRepository
      .createQueryBuilder("cp")
      .where("cp.company_name ILIKE :q", { q: `%${query}%` })
      .orderBy("cp.created_at", "DESC")
      .limit(limit)
      .getMany();
    return entities.map(entity => this.toDomain(entity));
  }

  async save(profile: DomainClientProfile): Promise<DomainClientProfile> {
    const props = profile.snapshot();
    const entity = await this.clientProfileRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Client profile not found");
    Object.assign(entity, this.toPersistence(profile));
    const saved = await this.clientProfileRepository.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: ClientProfile): DomainClientProfile {
    return DomainClientProfile.fromPersistence({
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
      verification_status: entity.verification_status,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
