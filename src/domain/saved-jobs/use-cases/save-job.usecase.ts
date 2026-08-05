import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { SavedJobRepository } from "@/infrastructure/database/saved-jobs/saved-job.repository";
import { ResponseBuilder } from "@/common/responses";
import { createNotFoundError } from "@/common/responses/error.definition";
import { IApiResponse } from "@/common/interface/response.interface";
import { SavedJob } from "../entities/saved-job.entity";
import { SaveJobDto } from "@/presentation/saved-jobs/dto";

@Injectable()
export class SaveJobUseCase {
  private readonly logger = new StructuredLogger(SaveJobUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly savedJobRepo: SavedJobRepository,
  ) {}

  async execute(
    data: SaveJobDto,
  ): Promise<IApiResponse<{ saved: boolean }>> {
    try {
      const talent = await this.talentProfileRepo.findByUserId(data.userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      const job = await this.jobRepo.findByIdDomain(data.jobId);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      const existing = await this.savedJobRepo.findByTalentAndJob(
        talent.id,
        data.jobId,
      );
      if (!existing) {
        await this.savedJobRepo.createFromDomain(
          SavedJob.create({
            talent_profile_id: talent.id,
            job_id: data.jobId,
          }),
        );
      }

      return ResponseBuilder.success({ saved: true }, "Job saved successfully");
    } catch (error) {
      this.logger.error("Save job failed", error);
      return ResponseBuilder.internalError("Failed to save job");
    }
  }
}
