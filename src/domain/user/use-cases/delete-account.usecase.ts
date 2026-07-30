import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { DeviceTokenRepository } from "@/infrastructure/database/device-token/device-token.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class DeleteAccountUseCase {
  private readonly logger = new StructuredLogger(DeleteAccountUseCase.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly deviceTokenRepo: DeviceTokenRepository,
  ) {}

  async execute(data: { userId: string }): Promise<IApiResponse<null>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      if (!user) {
        return ResponseBuilder.success(null, "Account deleted successfully");
      }

      await this.userRepo.deleteDomain(data.userId);
      await this.deviceTokenRepo.deactivateByUserId(data.userId);

      this.logger.info("Account deleted", { userId: data.userId });

      return ResponseBuilder.success(null, "Account deleted successfully");
    } catch (error) {
      this.logger.error("Failed to delete account", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.internalError("Failed to delete account");
    }
  }
}
