import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResumeRepository } from "@/infrastructure/database/talent-resume/resume.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

/**
 * AdminDeleteResumeUseCase
 * Handles deletion of any resume by ID regardless of ownership (admin only)
 * Verifies resume exists before performing the delete operation
 */
@Injectable()
export class AdminDeleteResumeUseCase {
  private readonly logger = new StructuredLogger(AdminDeleteResumeUseCase.name);

  constructor(
    private readonly resumeRepo: ResumeRepository,
  ) {}

  async execute(data: { id: string }): Promise<IApiResponse<null>> {
    try {
      const resume = await this.resumeRepo.findByIdDomain(data.id);
      if (!resume) {
        return ResponseBuilder.error(
          createNotFoundError("Resume", "id"),
        );
      }

      await this.resumeRepo.delete(data.id);

      this.logger.info("Admin deleted resume", { id: data.id });

      return ResponseBuilder.success(null, "Resume deleted successfully");
    } catch (error) {
      this.logger.error("Admin delete resume failed", error);
      return ResponseBuilder.internalError("Failed to delete resume");
    }
  }
}
