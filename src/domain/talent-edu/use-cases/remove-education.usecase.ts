import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { EducationRepository } from "@/infrastructure/database/talent-edu/education.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

/**
 * RemoveEducationUseCase
 * Handles deletion of an education entry owned by the talent
 * Validates ownership before performing the delete operation
 */
@Injectable()
export class RemoveEducationUseCase {
  private readonly logger = new StructuredLogger(RemoveEducationUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly educationRepo: EducationRepository,
  ) {}

  async execute(data: { id: string; userId: string }): Promise<IApiResponse<null>> {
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

      await this.educationRepo.delete(data.id);

      this.logger.info("Education removed", { id: data.id });

      return ResponseBuilder.success(null, "Education removed successfully");
    } catch (error) {
      this.logger.error("Remove education failed", error);
      return ResponseBuilder.internalError("Failed to remove education");
    }
  }
}
