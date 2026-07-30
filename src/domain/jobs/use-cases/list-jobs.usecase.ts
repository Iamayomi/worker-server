import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListJobsData } from "../interface/job.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

/**
 * ListJobsUseCase
 * Lists published job listings with pagination
 */
@Injectable()
export class ListJobsUseCase {
  private readonly logger = new StructuredLogger(ListJobsUseCase.name);

  constructor(private readonly jobRepo: JobRepository) {}

  async execute(data: {
    page?: number;
    limit?: number;
  }): Promise<IApiResponse<ListJobsData>> {
    try {
      const page = data.page ?? 1;
      const limit = data.limit ?? 20;
      const { items, total } = await this.jobRepo.findPublishedSerialized(
        page,
        limit,
      );
      return ResponseBuilder.success(
        { jobs: items, pagination: buildPaginationMeta(total, page, limit) },
        "Jobs retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List jobs failed", error);
      return ResponseBuilder.internalError("Failed to retrieve jobs");
    }
  }
}
