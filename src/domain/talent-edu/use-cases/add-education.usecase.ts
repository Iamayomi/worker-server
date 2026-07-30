import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { EducationRepository } from "@/infrastructure/database/talent-edu/education.repository";
import { Education } from "../entities/education.entity";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { EducationData } from "../interfaces/education.interface";
import { CreateEducationDto } from "@/presentation/talent/dto/education/education.dto";

/**
 * AddEducationUseCase
 * Handles creation of a new education entry for the authenticated talent
 * Verifies talent profile exists before creating the record
 */
@Injectable()
export class AddEducationUseCase {
  private readonly logger = new StructuredLogger(AddEducationUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly educationRepo: EducationRepository,
  ) {}

  async execute(
    data: CreateEducationDto & { userId: string },
  ): Promise<IApiResponse<EducationData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const entity = Education.create({
        talent_id: profile.id!,
        institution: data.institution,
        degree: data.degree,
        field_of_study: data.fieldOfStudy,
        start_date: new Date(data.startDate),
        end_date: data.endDate ? new Date(data.endDate) : undefined,
        is_current: data.isCurrent,
        grade: data.grade,
        description: data.description,
      });

      const props = entity.snapshot();
      const saved = await this.educationRepo.create({
        talent_id: props.talent_id,
        institution: props.institution,
        degree: props.degree,
        field_of_study: props.field_of_study,
        start_date: props.start_date,
        end_date: props.end_date,
        is_current: props.is_current,
        grade: props.grade,
        description: props.description,
      });

      this.logger.info("Education added", {
        profileId: profile.id,
        institution: data.institution,
      });

      return ResponseBuilder.success(
        this.educationRepo.toDomain(saved).toJSON(),
        "Education added successfully",
      );
    } catch (error) {
      this.logger.error("Add education failed", error);
      return ResponseBuilder.internalError("Failed to add education");
    }
  }
}
