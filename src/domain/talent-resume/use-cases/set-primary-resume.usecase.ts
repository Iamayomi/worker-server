import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ResumeRepository } from "@/infrastructure/database/talent-resume/resume.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResumeData } from "../interfaces/resume.interface";

/**
 * SetPrimaryResumeUseCase
 * Handles marking a resume as the primary document for the talent
 * Unmarks all other resumes for the same talent before setting the new primary
 */
@Injectable()
export class SetPrimaryResumeUseCase {
  private readonly logger = new StructuredLogger(SetPrimaryResumeUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly resumeRepo: ResumeRepository,
  ) {}

  async execute(data: { id: string; userId: string }): Promise<IApiResponse<ResumeData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const resume = await this.resumeRepo.findByIdDomain(data.id);
      if (!resume || resume.talent_id !== profile.id) {
        return ResponseBuilder.error(
          createNotFoundError("Resume", "id"),
        );
      }

      await this.resumeRepo.clearPrimary(profile.id!);
      await this.resumeRepo.setPrimary(data.id);

      const updated = await this.resumeRepo.findByIdDomain(data.id);

      this.logger.info("Resume set as primary", { id: data.id });

      return ResponseBuilder.success(
        updated!.toJSON(),
        "Resume set as primary successfully",
      );
    } catch (error) {
      this.logger.error("Set primary resume failed", error);
      return ResponseBuilder.internalError("Failed to set primary resume");
    }
  }
}
