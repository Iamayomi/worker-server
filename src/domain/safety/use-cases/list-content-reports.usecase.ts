import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ContentReportRepository } from "@/infrastructure/database/content-report/content-report.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ContentType, ModerationStatus } from "@/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { ListContentReportsData } from "../interface/content-moderation.interface";

export interface ListContentReportsInput {
  status?: ModerationStatus;
  targetType?: ContentType;
  reason?: string;
  reporterEmail?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ListContentReportsUseCase {
  private readonly logger = new StructuredLogger(
    ListContentReportsUseCase.name,
  );

  constructor(private readonly reportRepo: ContentReportRepository) {}

  async execute(
    data: ListContentReportsInput,
  ): Promise<IApiResponse<ListContentReportsData>> {
    try {
      const { reports, total, byStatus } = await this.reportRepo.listPaginated(
        {
          status: data.status,
          targetType: data.targetType,
          reason: data.reason,
          reporterEmail: data.reporterEmail,
        },
        data.page,
        data.limit,
      );

      this.logger.debug("Content reports listed", {
        total,
        page: data.page,
      });

      return ResponseBuilder.success({
        reports,
        pagination: buildPaginationMeta(total, data.page, data.limit),
        stats: { total, byStatus },
      });
    } catch (error) {
      this.logger.error("List content reports failed", error);
      return ResponseBuilder.internalError("Failed to list content reports");
    }
  }
}
