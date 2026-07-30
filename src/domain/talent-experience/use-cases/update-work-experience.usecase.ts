import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { WorkExperienceData, WorkExperienceProps } from "../interfaces/work-experience.interface";
import { UpdateWorkExperienceDto } from "@/presentation/talent/dto/work-experience/work-experience.dto";

/**
 * UpdateWorkExperienceUseCase
 * Handles updates to an existing work experience entry owned by the talent
 * Validates ownership by matching talent_id before applying changes
 */
@Injectable()
export class UpdateWorkExperienceUseCase {
  private readonly logger = new StructuredLogger(UpdateWorkExperienceUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(
    data: UpdateWorkExperienceDto & { id: string; userId: string },
  ): Promise<IApiResponse<WorkExperienceData>> {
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

      const patch: Partial<WorkExperienceProps> = {};
      if (data.companyName !== undefined) patch.company_name = data.companyName;
      if (data.role !== undefined) patch.role = data.role;
      if (data.description !== undefined) patch.description = data.description;
      if (data.startDate !== undefined) patch.start_date = new Date(data.startDate);
      if (data.endDate !== undefined) patch.end_date = new Date(data.endDate);
      if (data.isCurrent !== undefined) patch.is_current = data.isCurrent;

      const updated = experience.update(patch);
      await this.workExperienceRepo.save(updated);

      this.logger.info("Work experience updated", { id: data.id });

      return ResponseBuilder.success(
        updated.toJSON(),
        "Work experience updated successfully",
      );
    } catch (error) {
      this.logger.error("Update work experience failed", error);
      return ResponseBuilder.internalError("Failed to update work experience");
    }
  }
}
