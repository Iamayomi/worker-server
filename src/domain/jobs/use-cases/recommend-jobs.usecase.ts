import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { RecommendJobsData } from "../interface/job.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

interface RecommendJobsInput {
  userId: string;
  page?: number;
  limit?: number;
}

/**
 * RecommendJobsUseCase
 * Recommends jobs to a talent based on their skills using LIKE matching
 * Fetches talent profile, extracts skills, and queries published jobs matching those skills
 */
@Injectable()
export class RecommendJobsUseCase {
  private readonly logger = new StructuredLogger(RecommendJobsUseCase.name);

  constructor(
    private readonly jobRepo: JobRepository,
    private readonly talentRepo: TalentRepository,
  ) {}

  async execute(
    data: RecommendJobsInput,
  ): Promise<IApiResponse<RecommendJobsData>> {
    try {
      const talent = await this.talentRepo.findByUserId(data.userId);

      if (!talent) {
        return ResponseBuilder.success(
          { jobs: [], pagination: buildPaginationMeta(0, 1, 20) },
          "No talent profile found",
        );
      }

      const snapshot = talent.snapshot();
      const page = data.page ?? 1;
      const limit = data.limit ?? 20;
      const { items, total } =
        await this.jobRepo.findPublishedBySkillsSerialized(
          snapshot.skills || [],
          limit,
          page,
        );
      return ResponseBuilder.success(
        { jobs: items, pagination: buildPaginationMeta(total, page, limit) },
        "Job recommendations retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Job recommendations failed", error);
      return ResponseBuilder.internalError("Failed to get job recommendations");
    }
  }
}
