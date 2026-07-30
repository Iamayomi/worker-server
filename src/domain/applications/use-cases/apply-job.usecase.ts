import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { Application } from "../entities/application.entity";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ApplicationData } from "../interface/application.interface";
import { CreateApplicationDto } from "@/presentation/applications/dto/application.dto";

/**
 * ApplyJobUseCase
 * Submits a job application for the authenticated talent
 * Validates talent profile and job existence, then persists the application
 */
@Injectable()
export class ApplyJobUseCase {
  private readonly logger = new StructuredLogger(ApplyJobUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly jobRepo: JobRepository,
    private readonly applicationRepo: ApplicationRepository,
  ) {}

  async execute(
    data: CreateApplicationDto & { userId: string },
  ): Promise<IApiResponse<ApplicationData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Talent", "userId"));
      }

      const job = await this.jobRepo.findByIdDomain(data.jobId);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      const entity = Application.create({
        job_id: data.jobId,
        talent_id: profile.id,
        cover_letter: data.coverLetter,
        proposed_rate: data.proposedRate,
        currency: data.currency,
      });

      const props = entity.snapshot();

      const saved = await this.applicationRepo.create({
        job_id: props.job_id,
        talent_id: props.talent_id,
        cover_letter: props.cover_letter,
        proposed_rate: props.proposed_rate,
        currency: props.currency,
      });

      this.logger.info("Application submitted", {
        jobId: data.jobId,
        profileId: profile.id,
      });

      return ResponseBuilder.success(
        this.applicationRepo.toDomain(saved).toJSON(),
        "Application submitted successfully",
      );
    } catch (error) {
      this.logger.error("Apply job failed", error);
      return ResponseBuilder.internalError("Failed to submit application");
    }
  }
}
