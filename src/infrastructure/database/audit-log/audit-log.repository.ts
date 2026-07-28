/**
 * =====================================================================================================
 * AUDIT LOG REPOSITORY - DATA ACCESS LAYER FOR AUDIT LOGS
 * =====================================================================================================
 *
 * @fileoverview Repository for AuditLogEntity with audit-specific operations
 * @author Worker Development Team
 * @version 1.0.0
 * @since 2025
 *
 * DESCRIPTION:
 * Extends base repository with audit-specific queries for logging,
 * tracking, and reporting user actions.
 *
 * FEATURES:
 * - Audit log creation
 * - User action tracking
 * - Entity-based lookups
 * - Action-based filtering
 *
 * =====================================================================================================
 */

import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AuditLogEntity } from "./audit-log.entity";
import { TypeOrmBaseRepository } from "../base";

@Injectable()
export class AuditLogRepository extends TypeOrmBaseRepository<AuditLogEntity> {
  constructor(
    @InjectRepository(AuditLogEntity)
    private readonly auditLogRepository: Repository<AuditLogEntity>,
  ) {
    super(auditLogRepository);
  }

  /**
   * Find audit logs by user ID
   */
  async findByUserId(userId: string): Promise<AuditLogEntity[]> {
    return await this.auditLogRepository.find({
      where: { user_id: userId },
      order: { created_at: "DESC" },
    });
  }

  /**
   * Find audit logs by entity type and ID
   */
  async findByEntity(
    entityType: string,
    entityId: string,
  ): Promise<AuditLogEntity[]> {
    return await this.auditLogRepository.find({
      where: { entity_type: entityType, entity_id: entityId },
      order: { created_at: "DESC" },
    });
  }

  /**
   * Find audit logs by action
   */
  async findByAction(action: string): Promise<AuditLogEntity[]> {
    return await this.auditLogRepository.find({
      where: { action },
      order: { created_at: "DESC" },
    });
  }

  /**
   * Find audit logs by entity type
   */
  async findByEntityType(entityType: string): Promise<AuditLogEntity[]> {
    return await this.auditLogRepository.find({
      where: { entity_type: entityType },
      order: { created_at: "DESC" },
    });
  }

  /**
   * Find audit logs by user ID and action
   */
  async findByUserAndAction(
    userId: string,
    action: string,
  ): Promise<AuditLogEntity[]> {
    return await this.auditLogRepository.find({
      where: { user_id: userId, action },
      order: { created_at: "DESC" },
    });
  }

  /**
   * Find audit logs with pagination
   */
  async findWithPagination(params: {
    page?: number;
    limit?: number;
    userId?: string;
    entityType?: string;
    action?: string;
  }): Promise<{ logs: AuditLogEntity[]; total: number }> {
    const page = params.page || 1;
    const limit = Math.min(params.limit || 50, 100);

    const where: Partial<Pick<AuditLogEntity, "user_id" | "entity_type" | "action">> = {};
    if (params.userId) where.user_id = params.userId;
    if (params.entityType) where.entity_type = params.entityType;
    if (params.action) where.action = params.action;

    const [logs, total] = await this.auditLogRepository.findAndCount({
      where,
      order: { created_at: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { logs, total };
  }

  /**
   * Get audit log statistics
   */
  async getAuditStatistics(): Promise<{
    totalLogs: number;
    logsByAction: Record<string, number>;
  }> {
    const totalLogs = await this.auditLogRepository.count();

    const logsByAction: Record<string, number> = {};
    const actionCounts = await this.auditLogRepository
      .createQueryBuilder("log")
      .select("log.action", "action")
      .addSelect("COUNT(*)", "count")
      .groupBy("log.action")
      .getRawMany();

    actionCounts.forEach((item: { action: string; count: string }) => {
      logsByAction[item.action] = parseInt(item.count);
    });

    return { totalLogs, logsByAction };
  }
}
