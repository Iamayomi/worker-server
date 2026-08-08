import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListWorkExperiencesData } from "../interface/work-experience.interface";

@Injectable()
export class ListWorkExperiencesUseCase {
  private readonly logger = new StructuredLogger(ListWorkExperiencesUseCase.name);

  constructor(
    private readonly workExperienceRepo: WorkExperienceRepository,
  ) {}

  async execute(
    talentProfileId: string,
  ): Promise<IApiResponse<ListWorkExperiencesData>> {
    try {
      const entities = await this.workExperienceRepo.listByTalentProfile(
        talentProfileId,
      );

      return ResponseBuilder.success(
        {
          items: entities.map((entity) =>
            this.workExperienceRepo.toDomain(entity).toJSON(),
          ),
        },
        "Work experiences retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List work experiences failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve work experiences",
      );
    }
  }
}
