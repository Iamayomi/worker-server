import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AuditLogEntity } from "./audit-log.entity";
import { AuditLog as DomainAuditLog } from "@/domain/safety/entities/audit-log.entity";
import { AuditLogData } from "@/domain/safety/interface/audit-log.interface";
import { TypeOrmBaseRepository } from "../base";
import { AuditAction, AuditSeverity, AuditTargetType } from "@/common";

export interface ListAuditLogsFilters {
  actorId?: string;
  action?: AuditAction;
  targetType?: AuditTargetType;
  severity?: AuditSeverity;
  actorEmail?: string;
  from?: string;
  to?: string;
}

@Injectable()
export class AuditLogRepository extends TypeOrmBaseRepository<AuditLogEntity> {
  constructor(
    @InjectRepository(AuditLogEntity)
    private readonly auditRepository: Repository<AuditLogEntity>,
  ) {
    super(auditRepository);
  }

  async createFromDomain(log: DomainAuditLog): Promise<DomainAuditLog> {
    const props = log.snapshot();
    const created = await this.create({
      actor_id: props.actor_id ?? null,
      actor_email: props.actor_email ?? null,
      action: props.action,
      target_type: props.target_type,
      target_id: props.target_id ?? null,
      severity: props.severity,
      ip_address: props.ip_address ?? null,
      user_agent: props.user_agent ?? null,
      metadata: props.metadata ?? null,
    });
    return this.toDomain(created);
  }

  async listPaginated(
    filters: ListAuditLogsFilters,
    page: number,
    limit: number,
  ): Promise<{ logs: AuditLogData[]; total: number }> {
    const qb = this.auditRepository
      .createQueryBuilder("a")
      .select("a.id", "id")
      .addSelect("a.actor_id", "actor_id")
      .addSelect("a.actor_email", "actor_email")
      .addSelect("a.action", "action")
      .addSelect("a.target_type", "target_type")
      .addSelect("a.target_id", "target_id")
      .addSelect("a.severity", "severity")
      .addSelect("a.ip_address", "ip_address")
      .addSelect("a.user_agent", "user_agent")
      .addSelect("a.metadata", "metadata")
      .addSelect("a.created_at", "created_at");

    if (filters.actorId) {
      qb.andWhere("a.actor_id = :actorId", { actorId: filters.actorId });
    }
    if (filters.action) {
      qb.andWhere("a.action = :action", { action: filters.action });
    }
    if (filters.targetType) {
      qb.andWhere("a.target_type = :targetType", {
        targetType: filters.targetType,
      });
    }
    if (filters.severity) {
      qb.andWhere("a.severity = :severity", { severity: filters.severity });
    }
    if (filters.actorEmail) {
      qb.andWhere("LOWER(a.actor_email) = LOWER(:actorEmail)", {
        actorEmail: filters.actorEmail,
      });
    }
    if (filters.from) {
      qb.andWhere("a.created_at >= :from", { from: filters.from });
    }
    if (filters.to) {
      qb.andWhere("a.created_at <= :to", { to: filters.to });
    }

    const total = await qb.clone().getCount();
    const rows = await qb
      .clone()
      .orderBy("a.created_at", "DESC")
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return { logs: rows as AuditLogData[], total };
  }

  toDomain(entity: AuditLogEntity): DomainAuditLog {
    return DomainAuditLog.fromPersistence({
      id: entity.id,
      actor_id: entity.actor_id,
      actor_email: entity.actor_email,
      action: entity.action,
      target_type: entity.target_type,
      target_id: entity.target_id,
      severity: entity.severity,
      ip_address: entity.ip_address,
      user_agent: entity.user_agent,
      metadata: entity.metadata,
      created_at: entity.created_at,
      updated_at: entity.updated_at,
    });
  }
}
