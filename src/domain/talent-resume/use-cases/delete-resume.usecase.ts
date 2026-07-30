import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ResumeRepository } from "@/infrastructure/database/talent-resume/resume.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

/**
 * DeleteResumeUseCase
 * Handles deletion of a resume document owned by the talent
 * Validates ownership before performing the delete operation
 */
@Injectable()
export class DeleteResumeUseCase {
  private readonly logger = new StructuredLogger(DeleteResumeUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly resumeRepo: ResumeRepository,
  ) {}

  async execute(data: {
    id: string;
    userId: string;
  }): Promise<IApiResponse<null>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Talent", "userId"));
      }

      const resume = await this.resumeRepo.findByIdDomain(data.id);
      if (!resume || resume.talent_id !== profile.id) {
        return ResponseBuilder.error(createNotFoundError("Resume", "id"));
      }

      await this.resumeRepo.delete(data.id);

      this.logger.info("Resume deleted", { id: data.id });

      return ResponseBuilder.success(null, "Resume deleted successfully");
    } catch (error) {
      this.logger.error("Delete resume failed", error);
      return ResponseBuilder.internalError("Failed to delete resume");
    }
  }
}
