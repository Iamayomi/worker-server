import { Injectable } from "@nestjs/common";
import { PlanType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { PlanGuardService } from "@/infrastructure/billing/plan-guard.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  TalentSearchData,
  TalentSearchPayload,
} from "../interface/talent-profile.interface";

/**
 * SearchTalentsUseCase
 * Lets employers (clients) search public talent profiles by keyword, skills,
 * country, employment type, work preference and experience range. This is a
 * premium feature gated behind the Pro plan.
 */
@Injectable()
export class SearchTalentsUseCase {
  private readonly logger = new StructuredLogger(SearchTalentsUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly planGuardService: PlanGuardService,
  ) {}

  async execute(
    userId: string,
    payload: TalentSearchPayload,
  ): Promise<IApiResponse<TalentSearchData>> {
    try {
      const gateMessage = await this.planGuardService.requirePlan(
        userId,
        PlanType.PRO,
        "Talent search",
      );
      if (gateMessage) {
        return ResponseBuilder.error(gateMessage);
      }

      const page = payload.page ?? 1;
      const limit = payload.limit ?? 20;

      const { items, total } = await this.talentProfileRepo.searchTalents({
        query: payload.query,
        skills: payload.skills,
        country: payload.country,
        employmentType: payload.employmentType,
        workPreference: payload.workPreference,
        minYearsExperience: payload.minYearsExperience,
        maxYearsExperience: payload.maxYearsExperience,
        minSalary: payload.minSalary,
        maxSalary: payload.maxSalary,
        availableBefore: payload.availableBefore,
        openToWorkOnly: payload.openToWorkOnly,
        verifiedOnly: payload.verifiedOnly,
        sort: payload.sort,
        page,
        limit,
      });

      const totalPages = Math.ceil(total / limit);

      return ResponseBuilder.success(
        {
          items: items.map(profile => profile.toJSON()),
          total,
          page,
          limit,
          totalPages,
        },
        "Talent profiles retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Talent search failed", error);
      return ResponseBuilder.internalError("Failed to search talent profiles");
    }
  }
}
