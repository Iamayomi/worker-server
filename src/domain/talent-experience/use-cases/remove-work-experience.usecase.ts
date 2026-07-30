import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

/**
 * RemoveWorkExperienceUseCase
 * Handles deletion of a work experience entry owned by the talent
 * Validates ownership before performing the delete operation
 */
@Injectable()
export class RemoveWorkExperienceUseCase {
  private readonly logger = new StructuredLogger(RemoveWorkExperienceUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(data: {
    id: string;
    userId: string;
  }): Promise<IApiResponse<null>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const experience = await this.workExperienceRepo.findByIdDomain(data.id);
      if (!experience || experience.talent_id !== profile.id) {
        return ResponseBuilder.error(
          createNotFoundError("WorkExperience", "id"),
        );
      }

      await this.workExperienceRepo.delete(data.id);

      this.logger.info("Work experience removed", { id: data.id });

      return ResponseBuilder.success(null, "Work experience removed successfully");
    } catch (error) {
      this.logger.error("Remove work experience failed", error);
      return ResponseBuilder.internalError("Failed to remove work experience");
    }
  }
}
