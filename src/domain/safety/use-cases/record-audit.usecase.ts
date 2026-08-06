import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AuditLogRepository } from "@/infrastructure/database/audit/audit-log.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuditAction, AuditSeverity, AuditTargetType } from "@/common";
import { AuditLog } from "../entities/audit-log.entity";
import { RecordAuditData } from "../interface/audit-log.interface";

export interface RecordAuditInput {
  actorId?: string;
  actorEmail?: string;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId?: string;
  severity?: AuditSeverity;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Internal service used to write security and admin-action audit trails.
 */
@Injectable()
export class RecordAuditUseCase {
  private readonly logger = new StructuredLogger(RecordAuditUseCase.name);

  constructor(private readonly auditRepo: AuditLogRepository) {}

  async execute(
    data: RecordAuditInput,
  ): Promise<IApiResponse<RecordAuditData>> {
    try {
      const log = await this.auditRepo.createFromDomain(
        AuditLog.create({
          actor_id: data.actorId ?? null,
          actor_email: data.actorEmail ?? null,
          action: data.action,
          target_type: data.targetType,
          target_id: data.targetId ?? null,
          severity: data.severity ?? AuditSeverity.INFO,
          ip_address: data.ipAddress ?? null,
          user_agent: data.userAgent ?? null,
          metadata: data.metadata ?? null,
        }),
      );

      return ResponseBuilder.success({ log: log.toJSON() });
    } catch (error) {
      this.logger.error("Failed to record audit log", error);
      return ResponseBuilder.internalError("Failed to record audit log");
    }
  }
}
