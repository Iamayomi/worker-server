import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientRepository } from "@/infrastructure/database/client/client.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobData, JobProps } from "../interface/job.interface";
import { UpdateJobDto } from "@/presentation/jobs/dto/job.dto";

/**
 * UpdateJobUseCase
 * Updates an existing job listing owned by the client
 * Validates ownership, applies partial patch, and persists changes
 */
@Injectable()
export class UpdateJobUseCase {
  private readonly logger = new StructuredLogger(UpdateJobUseCase.name);

  constructor(
    private readonly clientRepo: ClientRepository,
    private readonly jobRepo: JobRepository,
  ) {}

  async execute(
    data: UpdateJobDto & { id: string; userId: string },
  ): Promise<IApiResponse<JobData>> {
    try {
      const profile = await this.clientRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Client", "userId"));
      }

      const job = await this.jobRepo.findByIdDomain(data.id);
      if (!job || job.clientId !== profile.id) {
        return ResponseBuilder.error(createNotFoundError("Job", "id"));
      }

      const patch: Partial<JobProps> = {};
      if (data.title !== undefined) patch.title = data.title;
      if (data.description !== undefined) patch.description = data.description;
      if (data.employmentType !== undefined)
        patch.employment_type = data.employmentType;
      if (data.workPreference !== undefined)
        patch.work_preference = data.workPreference;
      if (data.location !== undefined) patch.location = data.location;
      if (data.salaryMin !== undefined) patch.salary_min = data.salaryMin;
      if (data.salaryMax !== undefined) patch.salary_max = data.salaryMax;
      if (data.currency !== undefined) patch.currency = data.currency;
      if (data.skillsRequired !== undefined)
        patch.skills_required = data.skillsRequired;
      if (data.experienceRequired !== undefined)
        patch.experience_required = data.experienceRequired;
      if (data.status !== undefined) patch.status = data.status;
      if (data.expiresAt !== undefined)
        patch.expires_at = new Date(data.expiresAt);

      const updated = job.update(patch);
      await this.jobRepo.save(updated);

      this.logger.info("Job updated", { id: data.id });

      return ResponseBuilder.success(
        updated.toJSON(),
        "Job updated successfully",
      );
    } catch (error) {
      this.logger.error("Update job failed", error);
      return ResponseBuilder.internalError("Failed to update job");
    }
  }
}
