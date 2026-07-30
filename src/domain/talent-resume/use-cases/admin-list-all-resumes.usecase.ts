import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResumeRepository } from "@/infrastructure/database/talent-resume/resume.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResumeData } from "../interfaces/resume.interface";

/**
 * AdminListAllResumesUseCase
 * Handles listing all resume documents across all talents (admin only)
 * No ownership filtering is applied
 */
@Injectable()
export class AdminListAllResumesUseCase {
  private readonly logger = new StructuredLogger(AdminListAllResumesUseCase.name);

  constructor(
    private readonly resumeRepo: ResumeRepository,
  ) {}

  async execute(): Promise<IApiResponse<ResumeData[]>> {
    try {
      const list = await this.resumeRepo.findAllSerialized();

      return ResponseBuilder.success(list, "Resumes retrieved successfully");
    } catch (error) {
      this.logger.error("Admin list resumes failed", error);
      return ResponseBuilder.internalError("Failed to list resumes");
    }
  }
}
