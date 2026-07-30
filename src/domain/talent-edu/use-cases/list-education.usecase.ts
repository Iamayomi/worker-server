import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { EducationRepository } from "@/infrastructure/database/talent-edu/education.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { EducationData } from "../interfaces/education.interface";

/**
 * ListEducationUseCase
 * Handles listing all education entries for the authenticated talent
 * Returns entries ordered by start date descending
 */
@Injectable()
export class ListEducationUseCase {
  private readonly logger = new StructuredLogger(ListEducationUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly educationRepo: EducationRepository,
  ) {}

  async execute(data: { userId: string }): Promise<IApiResponse<EducationData[]>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const list = await this.educationRepo.findByTalentIdSerialized(profile.id!);

      return ResponseBuilder.success(list, "Education list retrieved successfully");
    } catch (error) {
      this.logger.error("List education failed", error);
      return ResponseBuilder.internalError("Failed to list education");
    }
  }
}
