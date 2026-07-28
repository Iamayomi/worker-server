import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import {
  ResponseBuilder,
  createNotFoundError,
} from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  UpdateUserResponseData,
  UpdateUserData,
} from "../interface/user.interface";

@Injectable()
export class UpdateUserUseCase {
  private readonly logger = new StructuredLogger(UpdateUserUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(
    userId: string,
    input: UpdateUserData,
  ): Promise<IApiResponse<UpdateUserResponseData>> {
    try {
      const user = await this.userRepo.findByIdDomain(userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const updated = await this.userRepo.updateDomain(userId, input);

      // Emit event
      await this.authPublisher.userUpdated(userId, input);

      return ResponseBuilder.success(
        { user: updated.toJSON() },
        "User updated successfully",
      );
    } catch (error) {
      this.logger.error("Update user failed", error);
      return ResponseBuilder.internalError("Failed to update user");
    }
  }
}
