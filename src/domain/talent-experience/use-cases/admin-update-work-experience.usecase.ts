import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { WorkExperienceData } from "../interface/work-experience.interface";
import { AdminUpdateWorkExperienceDto } from "@/presentation/talent-experience/dto";

@Injectable()
export class AdminUpdateWorkExperienceUseCase {
  private readonly logger = new StructuredLogger(
    AdminUpdateWorkExperienceUseCase.name,
  );

  constructor(
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(
    data: AdminUpdateWorkExperienceDto & { id: string },
  ): Promise<IApiResponse<WorkExperienceData>> {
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

      const updated = experience.update({
        company_name: data.companyName,
        role: data.role,
        description: data.description,
        start_date: data.startDate ? new Date(data.startDate) : undefined,
        end_date:
          data.endDate !== undefined ? new Date(data.endDate) : undefined,
        is_current: data.isCurrent,
      });

      await this.workExperienceRepo.updateById(
        data.id,
        this.workExperienceRepo.toPersistence(updated),
      );

      const refreshed = await this.workExperienceRepo.findById(data.id);

      return ResponseBuilder.success(
        this.workExperienceRepo.toDomain(refreshed).toJSON(),
        "Work experience updated successfully",
      );
    } catch (error) {
      this.logger.error("Admin update work experience failed", error);
      return ResponseBuilder.internalError(
        "Failed to update work experience",
      );
    }
  }
}
