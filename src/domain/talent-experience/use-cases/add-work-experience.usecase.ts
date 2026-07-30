import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import { WorkExperience } from "../entities/work-experience.entity";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { WorkExperienceData } from "../interfaces/work-experience.interface";
import { CreateWorkExperienceDto } from "@/presentation/talent/dto/work-experience/work-experience.dto";

/**
 * AddWorkExperienceUseCase
 * Handles creation of a new work experience entry for the authenticated talent
 * Verifies talent profile exists before creating the record
 */
@Injectable()
export class AddWorkExperienceUseCase {
  private readonly logger = new StructuredLogger(AddWorkExperienceUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(
    data: CreateWorkExperienceDto & { userId: string },
  ): Promise<IApiResponse<WorkExperienceData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Talent", "userId"));
      }

      const entity = WorkExperience.create({
        talent_id: profile.id!,
        company_name: data.companyName,
        role: data.role,
        description: data.description,
        start_date: new Date(data.startDate),
        end_date: data.endDate ? new Date(data.endDate) : undefined,
        is_current: data.isCurrent,
      });

      const props = entity.snapshot();
      const saved = await this.workExperienceRepo.create({
        talent_id: props.talent_id,
        company_name: props.company_name,
        role: props.role,
        description: props.description,
        start_date: props.start_date,
        end_date: props.end_date,
        is_current: props.is_current,
      });

      this.logger.info("Work experience added", {
        profileId: profile.id,
        company: data.companyName,
      });

      return ResponseBuilder.success(
        this.workExperienceRepo.toDomain(saved).toJSON(),
        "Work experience added successfully",
      );
    } catch (error) {
      this.logger.error("Add work experience failed", error);
      return ResponseBuilder.internalError("Failed to add work experience");
    }
  }
}
