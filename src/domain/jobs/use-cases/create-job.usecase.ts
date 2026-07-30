import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientRepository } from "@/infrastructure/database/client/client.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { Job } from "../entities/job.entity";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobData } from "../interface/job.interface";
import { CreateJobDto } from "@/presentation/jobs/dto/job.dto";
import { JobStatus } from "@/common";

/**
 * CreateJobUseCase
 * Creates a new job listing for the authenticated client
 * Validates client profile, builds domain entity, and persists via JobRepository
 */
@Injectable()
export class CreateJobUseCase {
  private readonly logger = new StructuredLogger(CreateJobUseCase.name);

  constructor(
    private readonly clientRepo: ClientRepository,
    private readonly jobRepo: JobRepository,
  ) {}

  async execute(
    data: CreateJobDto & { userId: string },
  ): Promise<IApiResponse<JobData>> {
    try {
      const profile = await this.clientRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Client", "userId"));
      }

      const entity = Job.create({
        client_id: profile.id,
        title: data.title,
        description: data.description,
        employment_type: data.employmentType,
        work_preference: data.workPreference,
        location: data.location,
        salary_min: data.salaryMin,
        salary_max: data.salaryMax,
        currency: data.currency,
        skills_required: data.skillsRequired,
        experience_required: data.experienceRequired,
        status: JobStatus.DRAFT,
        expires_at: new Date(data.expiresAt),
      });

      const saved = await this.jobRepo.save(entity);

      this.logger.info("Job created", {
        profileId: profile.id,
        title: data.title,
      });

      return ResponseBuilder.success(
        saved.toJSON(),
        "Job created successfully",
      );
    } catch (error) {
      this.logger.error("Create job failed", error);
      return ResponseBuilder.internalError("Failed to create job");
    }
  }
}
