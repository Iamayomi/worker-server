import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { TalentProfileData } from "../interface/talent-profile.interface";

/**
 * GetTalentProfileUseCase
 * Returns the authenticated talent's own profile.
 */
@Injectable()
export class GetTalentProfileUseCase {
  private readonly logger = new StructuredLogger(GetTalentProfileUseCase.name);

  constructor(private readonly talentProfileRepo: TalentProfileRepository) {}

  async execute(userId: string): Promise<IApiResponse<TalentProfileData>> {
    try {
      const profile = await this.talentProfileRepo.findByUserId(userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      return ResponseBuilder.success(
        profile.toJSON(),
        "Talent profile retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get talent profile failed", error);
      return ResponseBuilder.internalError("Failed to retrieve talent profile");
    }
  }
}
