import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "../interface/user.repository.interface";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";

@Injectable()
export class GetUserUseCase {
  private readonly logger = new StructuredLogger(GetUserUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(id: string) {
    try {
      const user = await this.userRepo.findById(id);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }
      return ResponseBuilder.success(
        { user: user.toJSON() },
        "User retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get user failed", error instanceof Error ? error : new Error(String(error)));
      return ResponseBuilder.internalError("Failed to retrieve user");
    }
  }
}
