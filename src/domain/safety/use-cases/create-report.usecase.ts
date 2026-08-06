import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserReportRepository } from "@/infrastructure/database/safety/user-report.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createNotFoundError,
  createAlreadyExistsError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ReportReason } from "@/common";
import { UserReport } from "../entities/user-report.entity";
import { CreateReportData } from "../interface/safety.interface";

interface CreateReportInput {
  reporterId: string;
  reportedId: string;
  reason: ReportReason;
  description?: string;
}

@Injectable()
export class CreateReportUseCase {
  private readonly logger = new StructuredLogger(CreateReportUseCase.name);

  constructor(
    private readonly reportRepo: UserReportRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async execute(
    data: CreateReportInput,
  ): Promise<IApiResponse<CreateReportData>> {
    try {
      if (data.reporterId === data.reportedId) {
        return ResponseBuilder.error(
          createBadRequestError("You cannot report yourself"),
        );
      }

      const reported = await this.userRepo.findByIdDomain(data.reportedId);
      if (!reported) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const existing = await this.reportRepo.findActiveReport(
        data.reporterId,
        data.reportedId,
      );
      if (existing) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Report",
            "this user",
            "You have already reported this user and it is under review",
          ),
        );
      }

      const report = await this.reportRepo.createFromDomain(
        UserReport.create({
          reporter_id: data.reporterId,
          reported_id: data.reportedId,
          reason: data.reason,
          description: data.description?.trim() || undefined,
        }),
      );

      this.logger.info("User reported", {
        reporterId: data.reporterId,
        reportedId: data.reportedId,
        reason: data.reason,
      });

      return ResponseBuilder.success(
        { report: report.toJSON() },
        "Report submitted. Our team will review it shortly.",
      );
    } catch (error) {
      this.logger.error("Create report failed", error);
      return ResponseBuilder.internalError("Failed to submit report");
    }
  }
}
