import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ContentReportRepository } from "@/infrastructure/database/content-report/content-report.repository";
import { ArticleRepository } from "@/infrastructure/database/content/article.repository";
import { PageRepository } from "@/infrastructure/database/content/page.repository";
import { MessageRepository } from "@/infrastructure/database/chat/message.repository";
import { AuditLogRepository } from "@/infrastructure/database/audit/audit-log.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createBadRequestError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  AuditAction,
  AuditSeverity,
  AuditTargetType,
  ContentType,
  ModerationAction,
  ModerationStatus,
} from "@/common";
import { ReviewContentReportData } from "../interface/content-moderation.interface";
import { AuditLog } from "../entities/audit-log.entity";

export interface ReviewContentReportInput {
  reportId: string;
  adminId: string;
  status: ModerationStatus;
  action?: ModerationAction;
  adminNote?: string;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class ReviewContentReportUseCase {
  private readonly logger = new StructuredLogger(
    ReviewContentReportUseCase.name,
  );

  constructor(
    private readonly reportRepo: ContentReportRepository,
    private readonly articleRepo: ArticleRepository,
    private readonly pageRepo: PageRepository,
    private readonly messageRepo: MessageRepository,
    private readonly auditRepo: AuditLogRepository,
  ) {}

  async execute(
    data: ReviewContentReportInput,
  ): Promise<IApiResponse<ReviewContentReportData>> {
    try {
      const report = await this.reportRepo.findByIdDomain(data.reportId);
      if (!report) {
        return ResponseBuilder.error(createNotFoundError("Report", "id"));
      }

      const resolved = data.status === ModerationStatus.RESOLVED;
      const action = resolved
        ? (data.action ?? ModerationAction.NONE)
        : ModerationAction.NONE;

      if (data.status === ModerationStatus.DISMISSED) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Use 'resolved' to close a report; 'dismissed' is handled by setting action to none",
          ),
        );
      }

      let contentRemoved = false;
      if (action === ModerationAction.REMOVED) {
        contentRemoved = await this.removeContent(
          report.target_type,
          report.target_id,
        );
      }

      const updated = await this.reportRepo.save(
        report.update({
          status: data.status,
          action_taken: action,
          admin_id: data.adminId,
          admin_note: data.adminNote?.trim() || null,
          resolved_at: new Date(),
        }),
      );

      await this.auditRepo.createFromDomain(
        AuditLog.create({
          actor_id: data.adminId,
          action: contentRemoved
            ? AuditAction.CONTENT_REMOVED
            : AuditAction.CONTENT_REVIEWED,
          target_type: AuditTargetType.CONTENT,
          target_id: report.target_id,
          severity: contentRemoved ? AuditSeverity.WARNING : AuditSeverity.INFO,
          ip_address: data.ipAddress ?? null,
          user_agent: data.userAgent ?? null,
          metadata: {
            reportId: data.reportId,
            targetType: report.target_type,
            action,
            adminNote: data.adminNote,
          },
        }),
      );

      this.logger.info("Content report reviewed", {
        reportId: data.reportId,
        adminId: data.adminId,
        status: data.status,
        action,
        contentRemoved,
      });

      return ResponseBuilder.success(
        { report: updated.toJSON(), contentRemoved },
        contentRemoved
          ? "Content removed and report resolved"
          : "Content report reviewed",
      );
    } catch (error) {
      this.logger.error("Review content report failed", error);
      return ResponseBuilder.internalError("Failed to review content report");
    }
  }

  private async removeContent(
    targetType: ContentType,
    targetId: string,
  ): Promise<boolean> {
    switch (targetType) {
      case ContentType.ARTICLE:
        return this.articleRepo.softDeleteById(targetId);
      case ContentType.PAGE:
        return this.pageRepo.softDeleteById(targetId);
      case ContentType.MESSAGE:
        return this.messageRepo.softDeleteById(targetId);
      default:
        return false;
    }
  }
}
