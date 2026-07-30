import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  TalentData,
  TalentProps,
} from "../interface/talent.interface";
import { UpdateTalentDto } from "@/presentation/talent/dto/talent.dto";

/**
 * UpdateTalentUseCase
 * Handles updating the authenticated talent's profile fields
 * Applies partial updates to the talent entity and persists changes
 */
@Injectable()
export class UpdateTalentUseCase {
  private readonly logger = new StructuredLogger(
    UpdateTalentUseCase.name,
  );

  constructor(
    private readonly talentRepo: TalentRepository,
  ) {}

  async execute(
    data: UpdateTalentDto & { userId: string },
  ): Promise<IApiResponse<TalentData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const patch: Partial<TalentProps> = {};
      if (data.firstName !== undefined) patch.first_name = data.firstName;
      if (data.lastName !== undefined) patch.last_name = data.lastName;
      if (data.country !== undefined) patch.country = data.country;
      if (data.phone !== undefined) patch.phone = data.phone;
      if (data.professionalTitle !== undefined)
        patch.professional_title = data.professionalTitle;
      if (data.bio !== undefined) patch.bio = data.bio;
      if (data.yearsOfExperience !== undefined)
        patch.years_of_experience = data.yearsOfExperience;
      if (data.employmentType !== undefined)
        patch.employment_type = data.employmentType;
      if (data.workPreference !== undefined)
        patch.work_preference = data.workPreference;
      if (data.skills !== undefined) patch.skills = data.skills;
      if (data.portfolioUrl !== undefined)
        patch.portfolio_url = data.portfolioUrl;
      if (data.linkedinUrl !== undefined) patch.linkedin_url = data.linkedinUrl;
      if (data.githubUrl !== undefined) patch.github_url = data.githubUrl;
      if (data.avatarUrl !== undefined) patch.avatar_url = data.avatarUrl;
      if (data.languages !== undefined) patch.languages = data.languages;
      if (data.availabilityStatus !== undefined) patch.availability_status = data.availabilityStatus;

      const updated = profile.update(patch);
      const saved = await this.talentRepo.save(updated);
      return ResponseBuilder.success(
        saved.toJSON(),
        "Talent profile updated successfully",
      );
    } catch (error) {
      this.logger.error("Update talent profile failed", error);
      return ResponseBuilder.internalError("Failed to update talent profile");
    }
  }
}
