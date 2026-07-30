import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ResumeRepository } from "@/infrastructure/database/talent-resume/resume.repository";
import { Resume } from "../entities/resume.entity";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResumeData } from "../interfaces/resume.interface";

/**
 * AdminUploadResumeUseCase
 * Handles creation of a resume document on behalf of a talent user (admin only)
 * Accepts a userId parameter to associate the resume with the specified talent
 */
@Injectable()
export class AdminUploadResumeUseCase {
  private readonly logger = new StructuredLogger(AdminUploadResumeUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly resumeRepo: ResumeRepository,
  ) {}

  async execute(data: {
    userId: string;
    name: string;
    fileUrl: string;
    fileType?: string;
    isPrimary?: boolean;
  }): Promise<IApiResponse<ResumeData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const existingCount = await this.resumeRepo.countByTalentId(profile.id!);
      const isPrimary = data.isPrimary ?? existingCount === 0;

      const entity = Resume.create({
        talent_id: profile.id!,
        name: data.name,
        file_url: data.fileUrl,
        file_type: data.fileType,
        is_primary: isPrimary,
      });

      const props = entity.snapshot();
      const saved = await this.resumeRepo.create({
        talent_id: props.talent_id,
        name: props.name,
        file_url: props.file_url,
        file_type: props.file_type,
        is_primary: props.is_primary,
      });

      this.logger.info("Admin uploaded resume", {
        profileId: profile.id,
        name: data.name,
      });

      return ResponseBuilder.success(
        this.resumeRepo.toDomain(saved).toJSON(),
        "Resume uploaded successfully",
      );
    } catch (error) {
      this.logger.error("Admin upload resume failed", error);
      return ResponseBuilder.internalError("Failed to upload resume");
    }
  }
}
