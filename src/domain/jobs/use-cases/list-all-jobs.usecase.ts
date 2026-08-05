import { Injectable } from "@nestjs/common";
import { JobStatus } from "@/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListAllJobsData } from "../interface/job.interface";

/**
 * ListAllJobsUseCase
 * Lists every job across all clients for admin views, with search,
 * status filter and pagination.
 */
@Injectable()
export class ListAllJobsUseCase {
  private readonly logger = new StructuredLogger(ListAllJobsUseCase.name);

  constructor(private readonly jobRepo: JobRepository) {}

  async execute(data: {
    query?: string;
    status?: JobStatus;
    page?: number;
    limit?: number;
  }): Promise<IApiResponse<ListAllJobsData>> {
    try {
      const page = data.page ?? 1;
      const limit = Math.min(data.limit ?? 20, 100);

      const { items, total } = await this.jobRepo.findAllPaginated({
        query: data.query,
        status: data.status,
        page,
        limit,
      });

      return ResponseBuilder.success(
        {
          jobs: items,
          pagination: buildPaginationMeta(total, page, limit),
        },
        "Jobs retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List all jobs failed", error);
      return ResponseBuilder.internalError("Failed to retrieve jobs");
    }
  }
}
