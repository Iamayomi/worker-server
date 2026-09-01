import { Injectable } from "@nestjs/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListJobsData } from "../interface/job.interface";

/**
 * RecommendJobsUseCase
 * Returns published jobs scored against the talent's profile. Scoring,
 * ordering and pagination are computed in the database query.
 */
@Injectable()
export class RecommendJobsUseCase {
  private readonly logger = new StructuredLogger(RecommendJobsUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jobRepo: JobRepository,
  ) {}

  async execute(data: {
    userId: string;
    page?: number;
    limit?: number;
    locationCountry?: string;
  }): Promise<IApiResponse<ListJobsData>> {
    try {
      const page = data.page ?? 1;
      const limit = Math.min(data.limit ?? 20, 100);

      const talent = await this.talentProfileRepo.findByUserId(data.userId);
      if (!talent) {
        return ResponseBuilder.success(
          {
            jobs: [],
            pagination: buildPaginationMeta(0, page, limit),
          },
          "Job recommendations retrieved successfully",
        );
      }

      const { items, total } = await this.jobRepo.recommendForTalent({
        skills: talent.skills,
        workPreference: talent.work_preference,
        employmentType: talent.employment_type,
        yearsOfExperience: talent.years_of_experience,
        locationCountry: talent.country,
        page,
        limit,
      });

      const jobs = items.map(row => {
        const matchScore = row.matchScore ?? 0;
        return {
          ...this.jobRepo.toData(row),
          matchLabel:
            matchScore >= 75
              ? ("Perfect Match" as const)
              : matchScore >= 50
                ? ("Solid Match" as const)
                : undefined,
        };
      });

      return ResponseBuilder.success(
        {
          jobs,
          pagination: buildPaginationMeta(total, page, limit),
        },
        "Job recommendations retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Recommend jobs failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve job recommendations",
      );
    }
  }
}
