import { Inject, Injectable } from "@nestjs/common";
import { UserStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { USER_REPOSITORY } from "@/infrastructure/database/database.module";
import { AuthEventPublisher } from "@/infrastructure/events/publishers/auth.publisher";
import { IApiResponse } from "@/common/interface/response.interface";
import { SuspendUserDto } from "@/presentation/admin/dto/admin.dto";
import { SuspendUserData } from "../interface/user.interface";

@Injectable()
export class SuspendUserUseCase {
  private readonly logger = new StructuredLogger(SuspendUserUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepo: UserRepository,
    private readonly authPublisher: AuthEventPublisher,
  ) {}

  async execute(userId: string, dto: SuspendUserDto = {}): Promise<IApiResponse<SuspendUserData>> {
    try {
      const user = await this.userRepo.findByIdDomain(userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      if (user.status === UserStatus.SUSPENDED) {
        return ResponseBuilder.error({
          message: "User is already suspended",
          code: "ALREADY_EXISTS",
          statusCode: 409,
        });
      }

      const updated = await this.userRepo.save(
        user.update({ status: UserStatus.SUSPENDED }),
      );
      // Emit event
      await this.authPublisher.userSuspended(userId, dto.reason);

      this.logger.info("User suspended", {
        userId,
        reason: dto.reason || "No reason provided",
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
