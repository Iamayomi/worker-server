import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IUserRepository } from "../interface/user.repository.interface";
import { UpdateUserInput } from "../interface/user.interface";
import {
  ResponseBuilder,
  createNotFoundError,
  createAlreadyExistsError,
} from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";

@Injectable()
export class UpdateUserUseCase {
  private readonly logger = new StructuredLogger(UpdateUserUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: IUserRepository,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(userId: string, input: UpdateUserInput) {
    try {
      const user = await this.userRepo.findById(userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      if (input.username && input.username !== user.username) {
        const exists = await this.userRepo.existsByUsername(input.username);
        if (exists) {
          return ResponseBuilder.error(
            createAlreadyExistsError("User", "username"),
          );
        }
      }

      const updated = await this.userRepo.update(userId, input);

      // Emit event
      await this.authPublisher.userUpdated(userId, input);

      return ResponseBuilder.success(
        { user: updated.toJSON() },
        "User updated successfully",
      );
    } catch (error) {
      this.logger.error("Update user failed", error instanceof Error ? error : new Error(String(error)));
      return ResponseBuilder.internalError("Failed to update user");
    }
  }
}
