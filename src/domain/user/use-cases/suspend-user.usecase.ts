import { Injectable } from "@nestjs/common";
import { UserStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { IApiResponse } from "@/common/interface/response.interface";
import { SuspendUserData } from "../interface/user.interface";

interface SuspendUserInput {
  userId: string;
  reason?: string;
}

@Injectable()
export class SuspendUserUseCase {
  private readonly logger = new StructuredLogger(SuspendUserUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(
    data: SuspendUserInput,
  ): Promise<IApiResponse<SuspendUserData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      if (user.status === UserStatus.SUSPENDED) {
        return ResponseBuilder.error("User is already suspended");
      }

      const updated = await this.userRepo.save(
        user.update({ status: UserStatus.SUSPENDED }),
      );

      await this.authPublisher.userSuspended(data.userId, data.reason);

      this.logger.info("User suspended", {
        userId: data.userId,
        reason: data.reason || "No reason provided",
      });

      return ResponseBuilder.success(
        { user: updated.toJSON() },
        "User suspended successfully",
      );
    } catch (error) {
      this.logger.error("Suspend user failed", error);
      return ResponseBuilder.internalError("Failed to suspend user");
    }
  }
}
