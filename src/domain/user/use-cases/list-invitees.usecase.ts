import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListInviteesDto } from "@/presentation/user/dto/user.dto";
import { ListInviteesData } from "../interface/user.interface";

@Injectable()
export class ListInviteesUseCase {
  private readonly logger = new StructuredLogger(ListInviteesUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
  ) {}

  async execute(
    data: ListInviteesDto,
  ): Promise<IApiResponse<ListInviteesData>> {
    try {
      const inviter = await this.userRepo.findByIdDomain(data.userId);
      if (!inviter) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const safePage = Math.max(1, data.page ?? 1);
      const safeLimit = Math.min(Math.max(1, data.limit ?? 10), 100);
      const { users, total } = await this.userRepo.findByInviterId(
        data.userId,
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
