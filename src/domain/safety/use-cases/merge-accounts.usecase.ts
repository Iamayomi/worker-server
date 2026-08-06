import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AccountLinkRepository } from "@/infrastructure/database/account-link/account-link.repository";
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
} from "@/common";
import { AuditLog } from "../entities/audit-log.entity";
import { MergeAccountsData } from "../interface/duplicate.interface";

export interface MergeAccountsInput {
  primaryUserId: string;
  duplicateUserId: string;
  adminId: string;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class MergeAccountsUseCase {
  private readonly logger = new StructuredLogger(MergeAccountsUseCase.name);

  constructor(
    private readonly linkRepo: AccountLinkRepository,
    private readonly userRepo: UserRepository,
    private readonly auditRepo: AuditLogRepository,
  ) {}

  async execute(
    data: MergeAccountsInput,
  ): Promise<IApiResponse<MergeAccountsData>> {
    try {
      if (data.primaryUserId === data.duplicateUserId) {
        return ResponseBuilder.error(
          createBadRequestError("Primary and duplicate accounts must differ"),
        );
      }

      const primary = await this.userRepo.findByIdDomain(data.primaryUserId);
      if (!primary) {
        return ResponseBuilder.error(createNotFoundError("Primary user", "id"));
      }

      const duplicate = await this.userRepo.findByIdDomain(
        data.duplicateUserId,
      );
      if (!duplicate) {
        return ResponseBuilder.error(
          createNotFoundError("Duplicate user", "id"),
        );
      }

      const { reassigned, dropped } = await this.linkRepo.mergeLinks(
        data.duplicateUserId,
        data.primaryUserId,
      );

      await this.userRepo.updateStatus(
        data.duplicateUserId,
        UserStatus.BLOCKED,
      );

      await this.auditRepo.createFromDomain(
        AuditLog.create({
          actor_id: data.adminId,
          action: AuditAction.ACCOUNTS_MERGED,
          target_type: AuditTargetType.ACCOUNT,
          target_id: data.duplicateUserId,
          severity: AuditSeverity.WARNING,
          ip_address: data.ipAddress ?? null,
          user_agent: data.userAgent ?? null,
          metadata: {
            primaryUserId: data.primaryUserId,
            duplicateUserId: data.duplicateUserId,
            reassigned,
            dropped,
          },
        }),
      );

      this.logger.info("Accounts merged", {
        primaryUserId: data.primaryUserId,
        duplicateUserId: data.duplicateUserId,
        reassigned,
        dropped,
      });

      return ResponseBuilder.success(
        {
          primaryUserId: data.primaryUserId,
          mergedUserId: data.duplicateUserId,
          email: duplicate.email,
          message: `Duplicate account merged into ${primary.email}. Links reassigned (${reassigned}), dropped (${dropped}).`,
        },
        "Duplicate account merged",
      );
    } catch (error) {
      this.logger.error("Merge accounts failed", error);
      return ResponseBuilder.internalError("Failed to merge accounts");
    }
  }
}
