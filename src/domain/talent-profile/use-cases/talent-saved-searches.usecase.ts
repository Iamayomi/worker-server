import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentSavedSearchRepository } from "@/infrastructure/database/talent-saved-search/talent-saved-search.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  TalentSearchData,
  TalentSearchPayload,
} from "../interface/talent-profile.interface";
import {
  toSavedSearchData,
  SavedSearchData,
} from "./save-talent-search.usecase";

/**
 * TalentSavedSearchesUseCase (Phase 3, task 3.4)
 * List / delete / run an employer's saved talent searches. Running executes
 * the stored criteria through the standard search and stamps last_run_at.
 */
@Injectable()
export class TalentSavedSearchesUseCase {
  private readonly logger = new StructuredLogger(
    TalentSavedSearchesUseCase.name,
  );

  constructor(
    private readonly savedSearchRepo: TalentSavedSearchRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
  ) {}

  async list(
    userId: string,
  ): Promise<IApiResponse<{ searches: SavedSearchData[] }>> {
    try {
      const searches = await this.savedSearchRepo.findByUserId(userId);
      return ResponseBuilder.success(
        { searches: searches.map(toSavedSearchData) },
        "Saved searches retrieved",
      );
    } catch (error) {
      this.logger.error("List saved searches failed", error);
      return ResponseBuilder.internalError("Failed to list saved searches");
    }
  }

  async remove(
    userId: string,
    id: string,
  ): Promise<IApiResponse<{ deleted: boolean }>> {
    try {
      const existing = await this.savedSearchRepo.findByIdForUser(id, userId);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Saved search", "id"));
      }
      await this.savedSearchRepo.delete(id);
      return ResponseBuilder.success({ deleted: true }, "Saved search deleted");
    } catch (error) {
      this.logger.error("Delete saved search failed", error);
      return ResponseBuilder.internalError("Failed to delete saved search");
    }
  }

  async run(
    userId: string,
    id: string,
    page = 1,
    limit = 20,
  ): Promise<IApiResponse<TalentSearchData & { search: SavedSearchData }>> {
    try {
      const existing = await this.savedSearchRepo.findByIdForUser(id, userId);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Saved search", "id"));
      }
      const criteria: TalentSearchPayload = existing.criteria ?? {};
      const { items, total } = await this.talentProfileRepo.searchTalents({
        ...criteria,
        page,
        limit,
      });
      await this.savedSearchRepo.touchLastRun(id);
      return ResponseBuilder.success(
        {
          search: toSavedSearchData({ ...existing, last_run_at: new Date() }),
          items: items.map(profile => profile.toJSON()),
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
        "Saved search executed",
      );
    } catch (error) {
      this.logger.error("Run saved search failed", error);
      return ResponseBuilder.internalError("Failed to run saved search");
    }
  }
}
