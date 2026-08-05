import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { SavedJobRepository } from "@/infrastructure/database/saved-jobs/saved-job.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { SavedJobIdsData } from "../interface/saved-job.interface";

@Injectable()
export class ListSavedJobIdsUseCase {
  private readonly logger = new StructuredLogger(ListSavedJobIdsUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly savedJobRepo: SavedJobRepository,
  ) {}

  async execute(
    data: { userId: string },
  ): Promise<IApiResponse<SavedJobIdsData>> {
    try {
      const talent = await this.talentProfileRepo.findByUserId(data.userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.success(
          { ids: [] },
          "Saved job ids retrieved successfully",
        );
      }

      const ids = await this.savedJobRepo.findJobIdsByTalent(talent.id);

      return ResponseBuilder.success(
        { ids },
        "Saved job ids retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List saved job ids failed", error);
      return ResponseBuilder.internalError("Failed to retrieve saved jobs");
    }
  }
}
