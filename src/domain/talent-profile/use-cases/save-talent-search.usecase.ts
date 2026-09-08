import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PlanType } from "@/common";
import { PlanGuardService } from "@/infrastructure/billing/plan-guard.service";
import { TalentSavedSearchRepository } from "@/infrastructure/database/talent-saved-search/talent-saved-search.repository";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { TalentSearchPayload } from "../interface/talent-profile.interface";

export interface SavedSearchData {
  id: string;
  name: string;
  criteria: TalentSearchPayload;
  lastRunAt: Date | null;
  createdAt: Date;
}

const MAX_SAVED_SEARCHES = 20;

function toData(entity: {
  id: string;
  name: string;
  criteria: TalentSearchPayload;
  last_run_at: Date | null;
  created_at: Date;
}): SavedSearchData {
  return {
    id: entity.id,
    name: entity.name,
    criteria: entity.criteria ?? {},
    lastRunAt: entity.last_run_at,
    createdAt: entity.created_at,
  };
}

export { toData as toSavedSearchData };

/**
 * SaveTalentSearchUseCase (Phase 3, task 3.4)
 * Persists an employer's talent-search criteria under a name. Pro+ only.
 */
@Injectable()
export class SaveTalentSearchUseCase {
  private readonly logger = new StructuredLogger(SaveTalentSearchUseCase.name);

  constructor(
    private readonly savedSearchRepo: TalentSavedSearchRepository,
    private readonly planGuard: PlanGuardService,
  ) {}

  async execute(
    userId: string,
    name: string,
    criteria: TalentSearchPayload,
  ): Promise<IApiResponse<SavedSearchData>> {
    try {
      const denied = await this.planGuard.requirePlan(
        userId,
        PlanType.PRO,
        "Saved talent searches",
      );
      if (denied) {
        return ResponseBuilder.error(createBadRequestError(denied));
      }

      const trimmed = (name ?? "").trim().slice(0, 255);
      if (!trimmed) {
        return ResponseBuilder.error(createBadRequestError("name is required"));
      }

      const existing = await this.savedSearchRepo.findByUserId(userId);
      if (existing.length >= MAX_SAVED_SEARCHES) {
        return ResponseBuilder.error(
          createBadRequestError(
            `You can save at most ${MAX_SAVED_SEARCHES} searches`,
          ),
        );
      }

      const saved = await this.savedSearchRepo.create({
        user_id: userId,
        name: trimmed,
        criteria: {
          query: criteria.query,
          skills: criteria.skills,
          country: criteria.country,
          employmentType: criteria.employmentType,
          workPreference: criteria.workPreference,
          minYearsExperience: criteria.minYearsExperience,
          maxYearsExperience: criteria.maxYearsExperience,
          minSalary: criteria.minSalary,
          maxSalary: criteria.maxSalary,
          availableBefore: criteria.availableBefore,
          openToWorkOnly: criteria.openToWorkOnly,
          verifiedOnly: criteria.verifiedOnly,
          sort: criteria.sort,
        },
      });

      return ResponseBuilder.success(toData(saved), "Search saved", 201);
    } catch (error) {
      this.logger.error("Save talent search failed", error);
      return ResponseBuilder.internalError("Failed to save search");
    }
  }
}
