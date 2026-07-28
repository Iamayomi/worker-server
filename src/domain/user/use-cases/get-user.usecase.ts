import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { GetUserResponse } from "../interface/user.interface";

@Injectable()
export class GetUserUseCase {
  private readonly logger = new StructuredLogger(GetUserUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
  ) {}

  async execute(id: string): Promise<GetUserResponse> {
    try {
      const user = await this.userRepo.findByIdDomain(id);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }
      return ResponseBuilder.success(
        { user: user.toJSON() },
        "User retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get user failed", error);
      return ResponseBuilder.internalError("Failed to retrieve user");
    }
  }
}
