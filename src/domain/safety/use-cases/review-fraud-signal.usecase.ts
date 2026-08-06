import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FraudSignalRepository } from "@/infrastructure/database/fraud-signal/fraud-signal.repository";
import { AuditLogRepository } from "@/infrastructure/database/audit/audit-log.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  AuditAction,
  AuditSeverity,
  AuditTargetType,
  FraudSignalStatus,
} from "@/common";
import { AuditLog } from "../entities/audit-log.entity";
import { ReviewFraudSignalData } from "../interface/fraud.interface";

export interface ReviewFraudSignalInput {
  signalId: string;
  adminId: string;
  status: FraudSignalStatus;
  adminNote?: string;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class ReviewFraudSignalUseCase {
  private readonly logger = new StructuredLogger(ReviewFraudSignalUseCase.name);

  constructor(
    private readonly signalRepo: FraudSignalRepository,
    private readonly auditRepo: AuditLogRepository,
  ) {}

  async execute(
    data: ReviewFraudSignalInput,
  ): Promise<IApiResponse<ReviewFraudSignalData>> {
    try {
      const signal = await this.signalRepo.findByIdDomain(data.signalId);
      if (!signal) {
        return ResponseBuilder.error(createNotFoundError("Fraud signal", "id"));
      }

      const updated = await this.signalRepo.save(
        signal.update({
          status: data.status,
          reviewed_by: data.adminId,
          reviewed_at: new Date(),
          metadata: {
            ...(signal.snapshot().metadata ?? {}),
            admin_note: data.adminNote?.trim() || null,
          },
        }),
      );

      await this.auditRepo.createFromDomain(
        AuditLog.create({
          actor_id: data.adminId,
          action: AuditAction.FRAUD_SIGNAL_REVIEWED,
          target_type: AuditTargetType.FRAUD_SIGNAL,
          target_id: data.signalId,
          severity: AuditSeverity.WARNING,
          ip_address: data.ipAddress ?? null,
          user_agent: data.userAgent ?? null,
          metadata: {
            userId: signal.user_id,
            signalType: signal.signal_type,
            severity: signal.severity,
            status: data.status,
            adminNote: data.adminNote,
          },
        }),
      );

      this.logger.info("Fraud signal reviewed", {
        signalId: data.signalId,
        adminId: data.adminId,
        status: data.status,
      });

      return ResponseBuilder.success(
        { signal: updated.toJSON() },
        "Fraud signal reviewed",
      );
    } catch (error) {
      this.logger.error("Review fraud signal failed", error);
      return ResponseBuilder.internalError("Failed to review fraud signal");
    }
  }
}
