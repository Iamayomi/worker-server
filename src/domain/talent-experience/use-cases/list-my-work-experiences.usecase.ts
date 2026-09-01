import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListWorkExperiencesData } from "../interface/work-experience.interface";

@Injectable()
export class ListMyWorkExperiencesUseCase {
  private readonly logger = new StructuredLogger(
    ListMyWorkExperiencesUseCase.name,
  );

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(
    userId: string,
  ): Promise<IApiResponse<ListWorkExperiencesData>> {
    try {
      const talent = await this.talentProfileRepo.findByUserId(userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      const entities = await this.workExperienceRepo.listByTalentProfile(
        talent.id,
      );

      return ResponseBuilder.success(
        {
          items: entities.map(entity =>
            this.workExperienceRepo.toDomain(entity).toJSON(),
          ),
        },
        "Work experiences retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List my work experiences failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve work experiences",
      );
    }
  }
}
