import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListAllInvitesQueryDto } from "@/presentation/user/dto/user.dto";
import { ListAllInvitesData } from "../interface/user.interface";

/**
 * ListAllInvitesUseCase
 * Admin listing of every invited user across the platform, optionally
 * filtered by account type, status or inviter email, with aggregate stats.
 */
@Injectable()
export class ListAllInvitesUseCase {
  private readonly logger = new StructuredLogger(ListAllInvitesUseCase.name);

  constructor(private readonly userRepo: UserRepository) {}

  async execute(
    data: ListAllInvitesQueryDto,
  ): Promise<IApiResponse<ListAllInvitesData>> {
    try {
      const safePage = Math.max(1, data.page ?? 1);
      const safeLimit = Math.min(Math.max(1, data.limit ?? 10), 100);

      const { invitees, total } = await this.userRepo.findAllInvitesPaginated(
        {
          accountType: data.accountType,
          status: data.status,
          invitedByEmail: data.invitedByEmail,
        },
        safePage,
        safeLimit,
      );

      const stats = await this.userRepo.countAllInvitesStats();
      const totalPages = Math.ceil(total / safeLimit);

      return ResponseBuilder.success(
        {
          invitees,
          stats,
          pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages,
            hasNext: safePage < totalPages,
            hasPrevious: safePage > 1,
          },
        },
        "Invites retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List all invites failed", error);
      return ResponseBuilder.internalError("Failed to retrieve invites");
    }
  }
}
