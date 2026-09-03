import { Injectable } from "@nestjs/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { SavedJobRepository } from "@/infrastructure/database/saved-jobs/saved-job.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  ListSavedJobsData,
  SavedJobListItem,
} from "../interface/saved-job.interface";
import { ListSavedJobsQueryDto } from "@/presentation/saved-jobs/dto";

@Injectable()
export class ListSavedJobsUseCase {
  private readonly logger = new StructuredLogger(ListSavedJobsUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly savedJobRepo: SavedJobRepository,
  ) {}

  async execute(
    data: ListSavedJobsQueryDto & { userId: string },
  ): Promise<IApiResponse<ListSavedJobsData>> {
    try {
      const page = data.page ?? 1;
      const limit = Math.min(data.limit ?? 20, 100);

      const talent = await this.talentProfileRepo.findByUserId(data.userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.success(
          {
            jobs: [],
            pagination: buildPaginationMeta(0, page, limit),
          },
          "Saved jobs retrieved successfully",
        );
      }

      const { items, total } = await this.savedJobRepo.findByTalent(
        talent.id,
        page,
        limit,
      );

      const jobIds = items.map(item => item.job_id).filter(Boolean);
      const jobData = await this.jobRepo.findJobDataByIds(jobIds);
      const jobById = new Map(jobData.map(job => [job.id, job]));

      const jobs: SavedJobListItem[] = [];
      for (const item of items) {
        const job = jobById.get(item.job_id);
        if (job) {
          jobs.push({ ...job, savedAt: item.created_at });
        }
      }

      return ResponseBuilder.success(
        {
          jobs,
          pagination: buildPaginationMeta(total, page, limit),
        },
        "Saved jobs retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List saved jobs failed", error);
      return ResponseBuilder.internalError("Failed to retrieve saved jobs");
    }
  }
}
