import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ClientProfileData } from "../interface/client-profile.interface";

/**
 * GetClientProfileByIdUseCase
 * Returns a client profile by profile ID (public lookup, e.g. when a talent
 * views a job posted by the company).
 */
@Injectable()
export class GetClientProfileByIdUseCase {
  private readonly logger = new StructuredLogger(
    GetClientProfileByIdUseCase.name,
  );

  constructor(private readonly clientProfileRepo: ClientProfileRepository) {}

  async execute(profileId: string): Promise<IApiResponse<ClientProfileData>> {
    try {
      const entity = await this.clientProfileRepo.findById(profileId);
      if (!entity) {
        return ResponseBuilder.error(
          createNotFoundError("Client profile", "id"),
        );
      }

      return ResponseBuilder.success(
        this.clientProfileRepo.toDomain(entity).toJSON(),
        "Client profile retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get client profile by id failed", error);
      return ResponseBuilder.internalError("Failed to retrieve client profile");
    }
  }
}
