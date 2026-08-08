import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class AdminRemoveWorkExperienceUseCase {
  private readonly logger = new StructuredLogger(
    AdminRemoveWorkExperienceUseCase.name,
  );

  constructor(
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(
    data: { id: string; talentProfileId: string },
  ): Promise<IApiResponse<{ removed: boolean }>> {
    try {
      const entity = await this.workExperienceRepo.findById(data.id);
      if (!entity) {
        return ResponseBuilder.error(
          createNotFoundError("Work experience", "id"),
        );
      }

      const experience = this.workExperienceRepo.toDomain(entity);
      if (experience.talent_id !== data.talentProfileId) {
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
      this.logger.error("Admin remove work experience failed", error);
      return ResponseBuilder.internalError(
        "Failed to remove work experience",
      );
    }
  }
}
