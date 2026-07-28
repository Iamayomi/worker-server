import { Inject, Injectable } from "@nestjs/common";
import { UserStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { IApiResponse } from "@/common/interface/response.interface";
import { ActivateUserDto } from "@/presentation/user/dto/user.dto";
import { ActivateUserData } from "../interface/user.interface";

@Injectable()
export class ActivateUserUseCase {
  private readonly logger = new StructuredLogger(ActivateUserUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(data: ActivateUserDto): Promise<IApiResponse<ActivateUserData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      if (user.status === UserStatus.ACTIVE) {
        return ResponseBuilder.error({
          message: "User is already active",
          code: "ALREADY_EXISTS",
          statusCode: 409,
        });
      }

      const updated = await this.userRepo.save(
        user.update({ status: UserStatus.ACTIVE }),
      );
      // Emit event
      await this.authPublisher.userActivated(data.userId);

      this.logger.info("User activated", { userId: data.userId });

      return ResponseBuilder.success(
        { user: updated.toJSON() },
        "User activated successfully",
      );
    } catch (error) {
      this.logger.error("Activate user failed", error);
      return ResponseBuilder.internalError("Failed to activate user");
    }
  }
}
