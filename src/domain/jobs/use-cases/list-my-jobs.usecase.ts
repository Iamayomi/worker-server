import { Injectable } from "@nestjs/common";
import { JobStatus } from "@/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListJobsData } from "../interface/job.interface";

export interface ListMyJobsInput {
  userId: string;
  status?: JobStatus;
  page?: number;
  limit?: number;
}

/**
 * ListMyJobsUseCase
 * Lists the authenticated client's own jobs across all statuses.
 */
@Injectable()
export class ListMyJobsUseCase {
  private readonly logger = new StructuredLogger(ListMyJobsUseCase.name);

  constructor(
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
  ) {}

  async execute(data: ListMyJobsInput): Promise<IApiResponse<ListJobsData>> {
    try {
      const page = data.page ?? 1;
      const limit = Math.min(data.limit ?? 20, 100);

      const profile = await this.clientProfileRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.success(
          {
            jobs: [],
            pagination: buildPaginationMeta(0, page, limit),
          },
          "Jobs retrieved successfully",
        );
      }

      const { items, total } = await this.jobRepo.search({
        clientProfileId: profile.id,
        status: data.status,
        page,
        limit,
      });

      return ResponseBuilder.success(
        {
          jobs: items.map(row => this.jobRepo.toData(row)),
          pagination: buildPaginationMeta(total, page, limit),
        },
        "Jobs retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List my jobs failed", error);
      return ResponseBuilder.internalError("Failed to retrieve jobs");
    }
  }
}
