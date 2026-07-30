import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { EducationRepository } from "@/infrastructure/database/talent-edu/education.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { EducationData, EducationProps } from "../interfaces/education.interface";
import { UpdateEducationDto } from "@/presentation/talent/dto/education/education.dto";

/**
 * UpdateEducationUseCase
 * Handles updates to an existing education entry owned by the talent
 * Validates ownership by matching talent_id before applying changes
 */
@Injectable()
export class UpdateEducationUseCase {
  private readonly logger = new StructuredLogger(UpdateEducationUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly educationRepo: EducationRepository,
  ) {}

  async execute(
    data: UpdateEducationDto & { id: string; userId: string },
  ): Promise<IApiResponse<EducationData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const education = await this.educationRepo.findByIdDomain(data.id);
      if (!education || education.talent_id !== profile.id) {
        return ResponseBuilder.error(
          createNotFoundError("Education", "id"),
        );
      }

      const patch: Partial<EducationProps> = {};
      if (data.institution !== undefined) patch.institution = data.institution;
      if (data.degree !== undefined) patch.degree = data.degree;
      if (data.fieldOfStudy !== undefined) patch.field_of_study = data.fieldOfStudy;
      if (data.startDate !== undefined) patch.start_date = new Date(data.startDate);
      if (data.endDate !== undefined) patch.end_date = new Date(data.endDate);
      if (data.isCurrent !== undefined) patch.is_current = data.isCurrent;
      if (data.grade !== undefined) patch.grade = data.grade;
      if (data.description !== undefined) patch.description = data.description;

      const updated = education.update(patch);
      await this.educationRepo.save(updated);

      this.logger.info("Education updated", { id: data.id });

      return ResponseBuilder.success(
        updated.toJSON(),
        "Education updated successfully",
      );
    } catch (error) {
      this.logger.error("Update education failed", error);
      return ResponseBuilder.internalError("Failed to update education");
    }
  }
}
