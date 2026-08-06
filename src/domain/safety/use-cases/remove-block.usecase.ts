import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserBlockRepository } from "@/infrastructure/database/safety/user-block.repository";
import { AuditLogRepository } from "@/infrastructure/database/audit/audit-log.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuditAction, AuditSeverity, AuditTargetType } from "@/common";
import { RemoveBlockData } from "../interface/safety.interface";
import { AuditLog } from "../entities/audit-log.entity";

interface RemoveBlockInput {
  blockId: string;
  adminId?: string;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class RemoveBlockUseCase {
  private readonly logger = new StructuredLogger(RemoveBlockUseCase.name);

  constructor(
    private readonly blockRepo: UserBlockRepository,
    private readonly auditRepo: AuditLogRepository,
  ) {}

  async execute(
    data: RemoveBlockInput,
  ): Promise<IApiResponse<RemoveBlockData>> {
    try {
      const block = await this.blockRepo.findByIdDomain(data.blockId);
      if (!block) {
        return ResponseBuilder.error(createNotFoundError("Block", "id"));
      }

      await this.blockRepo.removeDomain(block);

      await this.auditRepo.createFromDomain(
        AuditLog.create({
          actor_id: data.adminId ?? null,
          action: AuditAction.USER_UNBLOCKED,
          target_type: AuditTargetType.BLOCK,
          target_id: data.blockId,
          severity: AuditSeverity.INFO,
          ip_address: data.ipAddress ?? null,
          user_agent: data.userAgent ?? null,
          metadata: {
            blockerId: block.blocker_id,
            blockedId: block.blocked_id,
          },
        }),
      );

      this.logger.info("Block removed by admin", { blockId: data.blockId });

      return ResponseBuilder.success(
        { blockId: data.blockId },
        "Block removed",
      );
    } catch (error) {
      this.logger.error("Remove block failed", error);
      return ResponseBuilder.internalError("Failed to remove block");
    }
  }
}
