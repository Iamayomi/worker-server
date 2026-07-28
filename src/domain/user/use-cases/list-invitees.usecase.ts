import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { ListInviteesResponse } from "../interface/user.interface";

@Injectable()
export class ListInviteesUseCase {
  private readonly logger = new StructuredLogger(ListInviteesUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
  ) {}

  async execute(
    userId: string,
    page = 1,
    limit = 10,
  ): Promise<ListInviteesResponse> {
    try {
      const inviter = await this.userRepo.findByIdDomain(userId);
      if (!inviter) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const safePage = Math.max(1, page);
      const safeLimit = Math.min(Math.max(1, limit), 100);
      const { users, total } = await this.userRepo.findByInviterId(
        userId,
        safePage,
        safeLimit,
      );

      const totalPages = Math.ceil(total / safeLimit);

      return ResponseBuilder.success(
        {
          invitees: users.map(u => u.toJSON()),
          pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages,
            hasNext: safePage < totalPages,
            hasPrevious: safePage > 1,
          },
        },
        "Invitees retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List invitees failed", error);
      return ResponseBuilder.internalError("Failed to retrieve invitees");
    }
  }
}
