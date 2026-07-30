import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { AuditRepository } from "@/infrastructure/database/audit/audit.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListAuditsData } from "../interface/audit.interface";
import { GetAuditsDto } from "@/presentation/admin/dto/admin.dto";

@Injectable()
export class QueryAuditUseCase {
  private readonly logger = new StructuredLogger(QueryAuditUseCase.name);

  constructor(private readonly auditRepo: AuditRepository) {}

  async execute(filter: GetAuditsDto): Promise<IApiResponse<ListAuditsData>> {
    try {
      const result = await this.auditRepo.findAll(filter);

      return ResponseBuilder.success(
        {
          items: result.items,
          pagination: buildPaginationMeta(
            result.total,
            result.page,
            result.limit,
          ),
        },
        "Audit logs retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Query audit logs failed", error);
      return ResponseBuilder.internalError("Failed to query audit logs");
    }
  }
}
