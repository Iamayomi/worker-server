import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { WorkExperienceData } from "../interfaces/work-experience.interface";

/**
 * ListWorkExperiencesUseCase
 * Handles listing all work experience entries for the authenticated talent
 * Returns entries ordered by start date descending
 */
@Injectable()
export class ListWorkExperiencesUseCase {
  private readonly logger = new StructuredLogger(ListWorkExperiencesUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(data: { userId: string }): Promise<IApiResponse<WorkExperienceData[]>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const experiences = await this.workExperienceRepo.findByTalentIdSerialized(profile.id!);

      return ResponseBuilder.success(
        experiences,
        "Work experiences retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List work experiences failed", error);
      return ResponseBuilder.internalError("Failed to list work experiences");
    }
  }
}
