import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EducationRepository } from "@/infrastructure/database/talent-education/education.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { EducationData } from "../interface/education.interface";
import { AdminUpdateEducationDto } from "@/presentation/talent-education/dto";

@Injectable()
export class AdminUpdateEducationUseCase {
  private readonly logger = new StructuredLogger(
    AdminUpdateEducationUseCase.name,
  );

  constructor(private readonly educationRepo: EducationRepository) {}

  async execute(
    data: AdminUpdateEducationDto & { id: string },
  ): Promise<IApiResponse<EducationData>> {
    try {
      const entity = await this.educationRepo.findById(data.id);
      if (!entity) {
        return ResponseBuilder.error(createNotFoundError("Education", "id"));
      }

      const education = this.educationRepo.toDomain(entity);
      if (education.talent_id !== data.talentProfileId) {
        return ResponseBuilder.error(
          createForbiddenError("Education", "ownership"),
        );
      }

      const updated = education.update({
        institution: data.institution,
        degree: data.degree,
        field_of_study: data.fieldOfStudy,
        start_date: data.startDate ? new Date(data.startDate) : undefined,
        end_date:
          data.endDate !== undefined ? new Date(data.endDate) : undefined,
        is_current: data.isCurrent,
        grade: data.grade,
        description: data.description,
      });

      await this.educationRepo.updateById(
        data.id,
        this.educationRepo.toPersistence(updated),
      );

      const refreshed = await this.educationRepo.findById(data.id);

      return ResponseBuilder.success(
        this.educationRepo.toDomain(refreshed).toJSON(),
        "Education updated successfully",
      );
    } catch (error) {
      this.logger.error("Admin update education failed", error);
      return ResponseBuilder.internalError("Failed to update education");
    }
  }
}
