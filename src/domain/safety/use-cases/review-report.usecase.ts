import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserReportRepository } from "@/infrastructure/database/safety/user-report.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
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
  UserStatus,
  ReportAction,
  ReportStatus,
} from "@/common";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { ReviewReportData } from "../interface/safety.interface";
import { AuditLog } from "../entities/audit-log.entity";

interface ReviewReportInput {
  reportId: string;
  adminId: string;
  status: ReportStatus;
  action?: ReportAction;
  adminNote?: string;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class ReviewReportUseCase {
  private readonly logger = new StructuredLogger(ReviewReportUseCase.name);

  constructor(
    private readonly reportRepo: UserReportRepository,
    private readonly userRepo: UserRepository,
    private readonly authPublisher: AuthEventPublisher,
    private readonly auditRepo: AuditLogRepository,
  ) {}

  async execute(
    data: ReviewReportInput,
  ): Promise<IApiResponse<ReviewReportData>> {
    try {
      const report = await this.reportRepo.findByIdDomain(data.reportId);
      if (!report) {
        return ResponseBuilder.error(createNotFoundError("Report", "id"));
      }

      const resolved = data.status === ReportStatus.RESOLVED;
      const action = resolved
        ? (data.action ?? ReportAction.NONE)
        : ReportAction.NONE;

      if (data.status === ReportStatus.DISMISSED) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Use 'resolved' to close a report; 'dismissed' is handled by setting action to none",
          ),
        );
      }

      if (action === ReportAction.SUSPENSION) {
        await this.userRepo.updateStatus(
          report.reported_id,
          UserStatus.SUSPENDED,
        );
        await this.authPublisher.userSuspended(
          report.reported_id,
          data.adminNote || "Suspended following a safety review",
        );
      }

      if (action === ReportAction.BAN) {
        await this.userRepo.updateStatus(
          report.reported_id,
          UserStatus.BLOCKED,
        );
        await this.authPublisher.userSuspended(
          report.reported_id,
          data.adminNote || "Account banned following a safety review",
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
          action: AuditAction.REPORT_REVIEWED,
          target_type: AuditTargetType.REPORT,
          target_id: data.reportId,
          severity:
            action === ReportAction.BAN
              ? AuditSeverity.CRITICAL
              : action === ReportAction.SUSPENSION
                ? AuditSeverity.WARNING
                : AuditSeverity.INFO,
          ip_address: data.ipAddress ?? null,
          user_agent: data.userAgent ?? null,
          metadata: {
            reportedId: report.reported_id,
            status: data.status,
            action,
            adminNote: data.adminNote,
          },
        }),
      );

      this.logger.info("Report reviewed", {
        reportId: data.reportId,
        adminId: data.adminId,
        status: data.status,
        action,
      });

      return ResponseBuilder.success(
        { report: updated.toJSON() },
        "Report reviewed",
      );
    } catch (error) {
      this.logger.error("Review report failed", error);
      return ResponseBuilder.internalError("Failed to review report");
    }
  }
}
