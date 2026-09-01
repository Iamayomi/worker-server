import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { WorkExperience } from "../entities/work-experience.entity";
import { WorkExperienceData } from "../interface/work-experience.interface";
import { AdminAddWorkExperienceDto } from "@/presentation/talent-experience/dto";

@Injectable()
export class AdminAddWorkExperienceUseCase {
  private readonly logger = new StructuredLogger(
    AdminAddWorkExperienceUseCase.name,
  );

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(
    data: AdminAddWorkExperienceDto,
  ): Promise<IApiResponse<WorkExperienceData>> {
    try {
      const talent = await this.talentProfileRepo.findById(
        data.talentProfileId,
      );
      if (!talent) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "id"),
        );
      }

      const experience = WorkExperience.create({
        talent_id: data.talentProfileId,
        company_name: data.companyName,
        role: data.role,
        description: data.description,
        start_date: new Date(data.startDate),
        end_date: data.endDate ? new Date(data.endDate) : undefined,
        is_current: data.isCurrent ?? false,
      });

      const created = await this.workExperienceRepo.create(
        this.workExperienceRepo.toPersistence(experience),
      );

      return ResponseBuilder.success(
        this.workExperienceRepo.toDomain(created).toJSON(),
        "Work experience added successfully",
      );
    } catch (error) {
      this.logger.error("Admin add work experience failed", error);
      return ResponseBuilder.internalError("Failed to add work experience");
    }
  }
}
