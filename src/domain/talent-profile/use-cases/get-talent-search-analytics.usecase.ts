import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AnalyticsEventType, AnalyticsTargetType, PlanType } from "@/common";
import { AnalyticsEventRepository } from "@/infrastructure/database/analytics/analytics-event.repository";
import { TalentOutreachRepository } from "@/infrastructure/database/talent-outreach/talent-outreach.repository";
import { TalentSavedSearchRepository } from "@/infrastructure/database/talent-saved-search/talent-saved-search.repository";
import { PlanGuardService } from "@/infrastructure/billing/plan-guard.service";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface TalentSearchAnalyticsData {
  profiles_viewed_7d: number;
  profiles_viewed_30d: number;
  views_chart: { date: string; count: number }[];
  outreach_sent_this_month: number;
  outreach_monthly_limit: number;
  saved_searches: number;
}

/**
 * GetTalentSearchAnalyticsUseCase (Phase 3, task 3.5)
 * Enterprise-only headhunting telemetry: how many talent profiles the
 * employer viewed, outreach sent against the monthly quota, saved searches.
 * Response rate is intentionally omitted — outreach has no reply mechanism
 * yet (follow-up when talent replies land).
 */
@Injectable()
export class GetTalentSearchAnalyticsUseCase {
  private readonly logger = new StructuredLogger(
    GetTalentSearchAnalyticsUseCase.name,
  );

  constructor(
    private readonly analyticsRepo: AnalyticsEventRepository,
    private readonly outreachRepo: TalentOutreachRepository,
    private readonly savedSearchRepo: TalentSavedSearchRepository,
    private readonly planGuard: PlanGuardService,
  ) {}

  async execute(
    userId: string,
    days = 30,
  ): Promise<IApiResponse<TalentSearchAnalyticsData>> {
    try {
      const denied = await this.planGuard.requirePlan(
        userId,
        PlanType.ENTERPRISE,
        "Talent search analytics",
      );
      if (denied) {
        return ResponseBuilder.error(createBadRequestError(denied));
      }

      const [viewed7, viewed30, viewRows, outreachSent, searches] =
        await Promise.all([
          this.analyticsRepo.countByActor(
            AnalyticsEventType.PROFILE_VIEW,
            AnalyticsTargetType.TALENT_PROFILE,
            userId,
            7,
          ),
          this.analyticsRepo.countByActor(
            AnalyticsEventType.PROFILE_VIEW,
            AnalyticsTargetType.TALENT_PROFILE,
            userId,
            30,
          ),
          this.analyticsRepo.countByDayForActor(
            AnalyticsEventType.PROFILE_VIEW,
            AnalyticsTargetType.TALENT_PROFILE,
            userId,
            days,
          ),
          this.outreachRepo.countByClientThisMonth(userId),
          this.savedSearchRepo.findByUserId(userId),
        ]);

      const entitlement = await this.planGuard.getEntitlement(userId);

      return ResponseBuilder.success(
        {
          profiles_viewed_7d: viewed7,
          profiles_viewed_30d: viewed30,
          views_chart: this.fillChart(viewRows, days),
          outreach_sent_this_month: outreachSent,
          outreach_monthly_limit: entitlement.limits.maxMonthlyOutreach,
          saved_searches: searches.length,
        },
        "Talent search analytics retrieved",
      );
    } catch (error) {
      this.logger.error("Talent search analytics failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve talent search analytics",
      );
    }
  }

  private fillChart(
    rows: { date: string; count: string }[],
    days: number,
  ): { date: string; count: number }[] {
    const byDate = new Map<string, number>();
    for (const row of rows) {
      const count = Number(row.count);
      if (!Number.isNaN(count)) byDate.set(row.date, count);
    }
    const chart: { date: string; count: number }[] = [];
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    for (let i = days - 1; i >= 0; i--) {
      const day = new Date(today);
      day.setUTCDate(today.getUTCDate() - i);
      const key = day.toISOString().slice(0, 10);
      chart.push({ date: key, count: byDate.get(key) ?? 0 });
    }
    return chart;
  }
}
