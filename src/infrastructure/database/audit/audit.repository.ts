import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, Between, FindOptionsWhere } from "typeorm";
import { AuditEntity } from "./audit.entity";
import { Audit } from "@/domain/audit/entities/audit.entity";
import { AuditData } from "@/domain/audit/interface/audit.interface";
import { TypeOrmBaseRepository } from "../base";

export interface AuditFilter {
  userId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedAudits {
  items: AuditData[];
  total: number;
  page: number;
  limit: number;
}

@Injectable()
export class AuditRepository extends TypeOrmBaseRepository<AuditEntity> {
  constructor(
    @InjectRepository(AuditEntity)
    private readonly repo: Repository<AuditEntity>,
  ) {
    super(repo);
  }

  async findByUserId(userId: string): Promise<Audit[]> {
    const entities = await this.repo.find({
      where: { user_id: userId },
      order: { created_at: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  async findByEntity(entityType: string, entityId: string): Promise<Audit[]> {
    const entities = await this.repo.find({
      where: { entity_type: entityType, entity_id: entityId },
      order: { created_at: "DESC" },
    });
    return entities.map(e => this.toDomain(e));
  }

  async findAll(filter: AuditFilter): Promise<PaginatedAudits> {
    const page = filter.page || 1;
    const limit = Math.min(filter.limit || 20, 100);
    const where: FindOptionsWhere<AuditEntity> = {};

    if (filter.userId) where.user_id = filter.userId;
    if (filter.action) where.action = filter.action;
    if (filter.entityType) where.entity_type = filter.entityType;
    if (filter.entityId) where.entity_id = filter.entityId;
    if (filter.dateFrom && filter.dateTo) {
      where.created_at = Between(
        new Date(filter.dateFrom),
        new Date(filter.dateTo),
      );
    } else if (filter.dateFrom) {
      where.created_at = Between(new Date(filter.dateFrom), new Date());
    }

    const [entities, total] = await this.repo.findAndCount({
      where,
      order: { created_at: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      items: entities.map(e => this.toDomain(e).toJSON()),
      total,
      page,
      limit,
    };
  }

  toPersistence(domain: Audit): Partial<AuditEntity> {
    const props = domain.snapshot();
    return {
      user_id: props.user_id,
      action: props.action,
      entity_type: props.entity_type,
      entity_id: props.entity_id,
      metadata: props.metadata,
      ip_address: props.ip_address,
      device_info: props.device_info,
    };
  }

  async save(domain: Audit): Promise<Audit> {
    const props = domain.snapshot();
    const entity = await this.repo.findOne({ where: { id: props.id } });
    if (!entity) throw new Error("Audit not found");
    Object.assign(entity, this.toPersistence(domain));
    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  toDomain(entity: AuditEntity): Audit {
    return Audit.fromPersistence({
      id: entity.id,
      user_id: entity.user_id,
      action: entity.action as any,
      entity_type: entity.entity_type,
      entity_id: entity.entity_id,
      metadata: entity.metadata,
      ip_address: entity.ip_address,
      device_info: entity.device_info,
      created_at: entity.created_at,
    });
  }
}
