import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserReportRepository } from "@/infrastructure/database/safety/user-report.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { ReportAction, ReportReason, ReportStatus } from "@/common";
import { ListReportsData } from "../interface/safety.interface";

interface ListReportsInput {
  status?: ReportStatus;
  reason?: ReportReason;
  action?: ReportAction;
  reportedEmail?: string;
  reporterEmail?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ListReportsUseCase {
  private readonly logger = new StructuredLogger(ListReportsUseCase.name);

  constructor(private readonly reportRepo: UserReportRepository) {}

  async execute(
    data: ListReportsInput,
  ): Promise<IApiResponse<ListReportsData>> {
    try {
      const { reports, total, byStatus } =
        await this.reportRepo.listReportsPaginated(
          {
            status: data.status,
            reason: data.reason,
            action: data.action,
            reportedEmail: data.reportedEmail,
            reporterEmail: data.reporterEmail,
          },
          data.page,
          data.limit,
        );

      return ResponseBuilder.success({
        reports,
        pagination: buildPaginationMeta(total, data.page, data.limit),
        stats: { total, byStatus },
      });
    } catch (error) {
      this.logger.error("List reports failed", error);
      return ResponseBuilder.internalError("Failed to list reports");
    }
  }
}
