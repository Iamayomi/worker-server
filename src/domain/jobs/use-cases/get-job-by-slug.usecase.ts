import { Injectable } from "@nestjs/common";
import { JobStatus, AnalyticsEventType, AnalyticsTargetType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { RecordAnalyticsEventUseCase } from "@/domain/analytics/use-cases/record-analytics-event.usecase";
import { ViewerContext } from "@/domain/analytics/interface/analytics.interface";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { JobData } from "../interface/job.interface";

/**
 * GetJobBySlugUseCase
 * Retrieves a single published job by its URL slug. Public endpoint.
 * Non-published jobs are only returned to the client that owns them.
 */
@Injectable()
export class GetJobBySlugUseCase {
  private readonly logger = new StructuredLogger(GetJobBySlugUseCase.name);

  constructor(
    private readonly jobRepo: JobRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly recordEventUseCase: RecordAnalyticsEventUseCase,
  ) {}

  async execute(data: {
    slug: string;
    userId?: string;
    viewer?: ViewerContext;
  }): Promise<IApiResponse<JobData>> {
    try {
      const job = await this.jobRepo.findJobDataBySlug(data.slug);
      if (!job) {
        return ResponseBuilder.error(createNotFoundError("Job", "slug"));
      }

      if (job.status === JobStatus.PUBLISHED) {
        this.recordView(job.id, data);
        return ResponseBuilder.success(job, "Job retrieved successfully");
      }

      const profile = data.userId
        ? await this.clientProfileRepo.findByUserId(data.userId)
        : null;
      if (profile?.id && profile.id === job.clientProfileId) {
        return ResponseBuilder.success(job, "Job retrieved successfully");
      }

      return ResponseBuilder.error(createNotFoundError("Job", "slug"));
    } catch (error) {
      this.logger.error("Get job by slug failed", error);
      return ResponseBuilder.internalError("Failed to retrieve job");
    }
  }

  private recordView(
    jobId: string,
    data: { userId?: string; viewer?: ViewerContext },
  ): void {
    void this.recordEventUseCase.execute({
      event_type: AnalyticsEventType.JOB_VIEW,
      target_type: AnalyticsTargetType.JOB,
      target_id: jobId,
      actor: data.userId
        ? { userId: data.userId, accountType: data.viewer?.accountType }
        : null,
      ip_address: data.viewer?.ip_address ?? null,
      user_agent: data.viewer?.user_agent ?? null,
    });
  }
}
