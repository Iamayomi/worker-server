import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { SavedJobRepository } from "@/infrastructure/database/saved-jobs/saved-job.repository";
import { ResponseBuilder } from "@/common/responses";
import { createNotFoundError } from "@/common/responses/error.definition";
import { IApiResponse } from "@/common/interface/response.interface";
import { SaveJobDto } from "@/presentation/saved-jobs/dto";

@Injectable()
export class UnsaveJobUseCase {
  private readonly logger = new StructuredLogger(UnsaveJobUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly savedJobRepo: SavedJobRepository,
  ) {}

  async execute(
    data: SaveJobDto,
  ): Promise<IApiResponse<{ saved: boolean }>> {
    try {
      const talent = await this.talentProfileRepo.findByUserId(data.userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      await this.savedJobRepo.hardDeleteByTalentAndJob(talent.id, data.jobId);

      return ResponseBuilder.success(
        { saved: false },
        "Job removed from saved jobs",
      );
    } catch (error) {
      this.logger.error("Unsave job failed", error);
      return ResponseBuilder.internalError("Failed to remove saved job");
    }
  }
}
