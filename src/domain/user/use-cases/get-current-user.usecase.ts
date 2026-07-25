import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "../interface/user.repository.interface";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";

@Injectable()
export class GetCurrentUserUseCase {
  private readonly logger = new StructuredLogger(GetCurrentUserUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(userId: string) {
    try {
      const user = await this.userRepo.findById(userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }
      return ResponseBuilder.success(
        { user: user.toJSON() },
        "Current user retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get current user failed", error instanceof Error ? error : new Error(String(error)));
      return ResponseBuilder.internalError("Failed to retrieve current user");
    }
  }
}
