import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { GetCurrentUserResponse } from "../interface/user.interface";

@Injectable()
export class GetCurrentUserUseCase {
  private readonly logger = new StructuredLogger(GetCurrentUserUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
  ) {}

  async execute(userId: string): Promise<GetCurrentUserResponse> {
    try {
      const user = await this.userRepo.findByIdDomain(userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }
      return ResponseBuilder.success(
        { user: user.toJSON() },
        "Current user retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get current user failed", error);
      return ResponseBuilder.internalError("Failed to retrieve current user");
    }
  }
}
