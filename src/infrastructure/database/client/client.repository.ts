import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ClientEntity } from "./client.entity";
import { Client } from "@/domain/client/entities/client.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class ClientRepository extends TypeOrmBaseRepository<ClientEntity> {
  constructor(
    @InjectRepository(ClientEntity)
    private readonly clientRepository: Repository<ClientEntity>,
  ) {
    super(clientRepository);
  }

  async findByUserId(userId: string): Promise<Client | null> {
    const entity = await this.clientRepository.findOne({
      where: { user_id: userId },
    });
    return entity ? this.toDomain(entity) : null;
  }

  async findByIdDomain(id: string): Promise<Client | null> {
    const entity = await this.clientRepository.findOne({
      where: { id },
    });
    return entity ? this.toDomain(entity) : null;
  }

  toPersistence(domain: Client): Partial<ClientEntity> {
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
    };
  }

  async save(profile: Client): Promise<Client> {
    const props = profile.snapshot();
    const entity = await this.clientRepository.findOne({
      where: { id: props.id },
    });
    if (!entity) throw new Error("Client not found");
    Object.assign(entity, this.toPersistence(profile));
    const saved = await this.clientRepository.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: ClientEntity): Client {
    return Client.fromPersistence({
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
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
