import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ClientProfileData } from "../interface/client-profile.interface";

/**
 * GetClientProfileUseCase
 * Returns the authenticated client's own profile.
 */
@Injectable()
export class GetClientProfileUseCase {
  private readonly logger = new StructuredLogger(GetClientProfileUseCase.name);

  constructor(private readonly clientProfileRepo: ClientProfileRepository) {}

  async execute(userId: string): Promise<IApiResponse<ClientProfileData>> {
    try {
      const profile = await this.clientProfileRepo.findByUserId(userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Client profile", "userId"),
        );
      }

      return ResponseBuilder.success(
        profile.toJSON(),
        "Client profile retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get client profile failed", error);
      return ResponseBuilder.internalError("Failed to retrieve client profile");
    }
  }
}
