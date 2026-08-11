import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ContentReportRepository } from "@/infrastructure/database/content-report/content-report.repository";
import { ArticleRepository } from "@/infrastructure/database/content/article.repository";
import { PageRepository } from "@/infrastructure/database/content/page.repository";
import { MessageRepository } from "@/infrastructure/database/chat/message.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createNotFoundError,
  createAlreadyExistsError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ContentType } from "@/common";
import { ContentReport } from "../entities/content-report.entity";
import { CreateContentReportData } from "../interface/content-moderation.interface";

export interface CreateContentReportInput {
  reporterId: string;
  targetType: ContentType;
  targetId: string;
  reason: string;
  description?: string;
}

@Injectable()
export class CreateContentReportUseCase {
  private readonly logger = new StructuredLogger(
    CreateContentReportUseCase.name,
  );

  constructor(
    private readonly reportRepo: ContentReportRepository,
    private readonly articleRepo: ArticleRepository,
    private readonly pageRepo: PageRepository,
    private readonly messageRepo: MessageRepository,
  ) {}

  async execute(
    data: CreateContentReportInput,
  ): Promise<IApiResponse<CreateContentReportData>> {
    try {
      const target = await this.findTarget(data.targetType, data.targetId);
      if (!target) {
        return ResponseBuilder.error(createNotFoundError("Content", "id"));
      }

      const existing = await this.reportRepo.findActiveReport(
        data.reporterId,
        data.targetType,
        data.targetId,
      );
      if (existing) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Content report",
            "this content",
            "You have already reported this content and it is under review",
          ),
        );
      }

      if (!data.reason.trim()) {
        return ResponseBuilder.error(
          createBadRequestError("A reason is required"),
        );
      }

      const report = await this.reportRepo.createFromDomain(
        ContentReport.create({
          reporter_id: data.reporterId,
          target_type: data.targetType,
          target_id: data.targetId,
          reason: data.reason,
          description: data.description,
        }),
      );

      this.logger.info("Content reported", {
        reporterId: data.reporterId,
        targetType: data.targetType,
        targetId: data.targetId,
        reason: data.reason,
      });

      return ResponseBuilder.success(
        { report: report.toJSON() },
        "Content reported. Our moderation team will review it shortly.",
      );
    } catch (error) {
      this.logger.error("Create content report failed", error);
      return ResponseBuilder.internalError("Failed to submit content report");
    }
  }

  private async findTarget(
    targetType: ContentType,
    targetId: string,
  ): Promise<boolean> {
    switch (targetType) {
      case ContentType.ARTICLE:
        return Boolean(await this.articleRepo.findById(targetId));
      case ContentType.PAGE:
        return Boolean(await this.pageRepo.findById(targetId));
      case ContentType.MESSAGE:
        return Boolean(await this.messageRepo.findById(targetId));
      default:
        return true;
    }
  }
}
