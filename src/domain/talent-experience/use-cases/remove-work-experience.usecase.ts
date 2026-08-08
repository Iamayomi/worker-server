import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class RemoveWorkExperienceUseCase {
  private readonly logger = new StructuredLogger(RemoveWorkExperienceUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(
    data: { id: string; userId: string },
  ): Promise<IApiResponse<{ removed: boolean }>> {
    try {
      const talent = await this.talentProfileRepo.findByUserId(data.userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      const entity = await this.workExperienceRepo.findById(data.id);
      if (!entity) {
        return ResponseBuilder.error(
          createNotFoundError("Work experience", "id"),
        );
      }

      const experience = this.workExperienceRepo.toDomain(entity);
      if (experience.talent_id !== talent.id) {
        return ResponseBuilder.error(
          createForbiddenError("Work experience", "ownership"),
        );
      }

      await this.workExperienceRepo.softDeleteById(data.id);

      return ResponseBuilder.success(
        { removed: true },
        "Work experience removed successfully",
      );
    } catch (error) {
      this.logger.error("Remove work experience failed", error);
      return ResponseBuilder.internalError(
        "Failed to remove work experience",
      );
    }
  }
}
