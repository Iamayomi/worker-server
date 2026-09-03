import { Injectable } from "@nestjs/common";
import { EmploymentType, WorkPreference, JobStatus } from "@/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListJobsData } from "../interface/job.interface";

export interface ListJobsInput {
  query?: string;
  category?: string;
  location?: string;
  employmentType?: EmploymentType;
  workPreference?: WorkPreference;
  experience?: string;
  page?: number;
  limit?: number;
  sort?: "newest" | "salary";
  status?: JobStatus;
  clientProfileId?: string;
}

/**
 * ListJobsUseCase
 * Public search over published jobs with filters and pagination.
 * When `clientProfileId` is set, lists that client's own jobs across statuses.
 */
@Injectable()
export class ListJobsUseCase {
  private readonly logger = new StructuredLogger(ListJobsUseCase.name);

  constructor(private readonly jobRepo: JobRepository) {}

  async execute(data: ListJobsInput): Promise<IApiResponse<ListJobsData>> {
    try {
      const page = data.page ?? 1;
      const limit = Math.min(data.limit ?? 20, 100);

      // Listings are filtered by `expires_at > NOW()`, so expired jobs are
      // already hidden here. The state flip to `expired` is handled entirely
      // by the periodic job-expiry background job, keeping this read path free
      // of any full-table UPDATE.
      const { items, total } = await this.jobRepo.search({
        query: data.query,
        category: data.category,
        location: data.location,
        employmentType: data.employmentType,
        workPreference: data.workPreference,
        experience: data.experience,
        status: data.status,
        clientProfileId: data.clientProfileId,
        page,
        limit,
        sort: data.sort,
      });

      return ResponseBuilder.success(
        {
          jobs: items.map(row => this.jobRepo.toData(row)),
          pagination: buildPaginationMeta(total, page, limit),
        },
        "Jobs retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List jobs failed", error);
      return ResponseBuilder.internalError("Failed to retrieve jobs");
    }
  }
}
