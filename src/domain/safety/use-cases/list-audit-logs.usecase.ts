import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AuditLogRepository } from "@/infrastructure/database/audit/audit-log.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuditAction, AuditSeverity, AuditTargetType } from "@/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { ListAuditLogsData } from "../interface/audit-log.interface";

export interface ListAuditLogsInput {
  actorId?: string;
  action?: AuditAction;
  targetType?: AuditTargetType;
  severity?: AuditSeverity;
  actorEmail?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ListAuditLogsUseCase {
  private readonly logger = new StructuredLogger(ListAuditLogsUseCase.name);

  constructor(private readonly auditRepo: AuditLogRepository) {}

  async execute(
    data: ListAuditLogsInput,
  ): Promise<IApiResponse<ListAuditLogsData>> {
    try {
      const { logs, total } = await this.auditRepo.listPaginated(
        {
          actorId: data.actorId,
          action: data.action,
          targetType: data.targetType,
          severity: data.severity,
          actorEmail: data.actorEmail,
          from: data.from,
          to: data.to,
        },
        data.page,
        data.limit,
      );

      this.logger.debug("Audit logs listed", { total, page: data.page });

      return ResponseBuilder.success({
        logs,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("List audit logs failed", error);
      return ResponseBuilder.internalError("Failed to list audit logs");
    }
  }
}
