import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { TalentData } from "../interface/talent.interface";

/**
 * GetTalentUseCase
 * Handles retrieval of the authenticated talent's full profile
 * Looks up the talent profile by userId from the auth context
 */
@Injectable()
export class GetTalentUseCase {
  private readonly logger = new StructuredLogger(GetTalentUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
  ) {}

  async execute(data: {
    userId: string;
  }): Promise<IApiResponse<TalentData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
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
