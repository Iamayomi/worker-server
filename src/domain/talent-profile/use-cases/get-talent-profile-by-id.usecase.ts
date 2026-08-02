import { Injectable } from "@nestjs/common";
import { ProfileVisibility } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { TalentProfileData } from "../interface/talent-profile.interface";

/**
 * GetTalentProfileByIdUseCase
 * Returns a talent profile by profile ID (public lookup, e.g. when a client
 * reviews an application).
 */
@Injectable()
export class GetTalentProfileByIdUseCase {
  private readonly logger = new StructuredLogger(
    GetTalentProfileByIdUseCase.name,
  );

  constructor(private readonly talentProfileRepo: TalentProfileRepository) {}

  async execute(profileId: string): Promise<IApiResponse<TalentProfileData>> {
    try {
      const entity = await this.talentProfileRepo.findById(profileId);
      if (!entity) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "id"),
        );
      }

      const profile = this.talentProfileRepo.toDomain(entity);
      if (profile.visibility === ProfileVisibility.PRIVATE) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "id"),
        );
      }

      return ResponseBuilder.success(
        profile.toJSON(),
        "Talent profile retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get talent profile by id failed", error);
      return ResponseBuilder.internalError("Failed to retrieve talent profile");
    }
  }
}
