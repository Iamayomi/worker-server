import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ResumeRepository } from "@/infrastructure/database/talent-resume/resume.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResumeData } from "../interfaces/resume.interface";

/**
 * ListResumesUseCase
 * Handles listing all resume documents for the authenticated talent
 * Returns resumes ordered by creation date descending
 */
@Injectable()
export class ListResumesUseCase {
  private readonly logger = new StructuredLogger(ListResumesUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly resumeRepo: ResumeRepository,
  ) {}

  async execute(data: { userId: string }): Promise<IApiResponse<ResumeData[]>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const list = await this.resumeRepo.findByTalentIdSerialized(profile.id!);

      return ResponseBuilder.success(list, "Resumes retrieved successfully");
    } catch (error) {
      this.logger.error("List resumes failed", error);
      return ResponseBuilder.internalError("Failed to list resumes");
    }
  }
}
