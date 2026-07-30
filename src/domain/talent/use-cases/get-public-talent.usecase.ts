import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface PublicTalentData {
  firstName: string;
  lastName: string;
  professionalTitle?: string;
  bio?: string;
  skills?: string[];
  country?: string;
  avatarUrl?: string;
}

/**
 * GetPublicTalentUseCase
 * Handles returning a publicly-visible talent profile by user ID
 * Strips sensitive fields and returns only public-facing data
 */
@Injectable()
export class GetPublicTalentUseCase {
  private readonly logger = new StructuredLogger(
    GetPublicTalentUseCase.name,
  );

  constructor(
    private readonly talentRepo: TalentRepository,
  ) {}

  async execute(data: {
    userId: string;
  }): Promise<IApiResponse<PublicTalentData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const props = profile.snapshot();

      return ResponseBuilder.success(
        {
          firstName: props.first_name,
          lastName: props.last_name,
          professionalTitle: props.professional_title,
          bio: props.bio,
          skills: props.skills,
          country: props.country,
          avatarUrl: props.avatar_url,
        },
        "Talent profile retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get public talent profile failed", error);
      return ResponseBuilder.internalError("Failed to retrieve talent profile");
    }
  }
}
