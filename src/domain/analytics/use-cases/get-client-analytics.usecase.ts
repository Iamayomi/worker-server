import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AnalyticsEventRepository } from "@/infrastructure/database/analytics/analytics-event.repository";
import { HireRatingRepository } from "@/infrastructure/database/hire-rating/hire-rating.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AnalyticsEventType, AnalyticsTargetType } from "@/common";
import {
  ClientAnalyticsData,
  DailyEntry,
  StatusCountEntry,
} from "../interface/analytics.interface";

const DEFAULT_CHART_DAYS = 30;

export interface GetClientAnalyticsInput {
  userId: string;
  days?: number;
}

function fillChart(
  rows: { date: string; count: string }[],
  days: number,
): DailyEntry[] {
  const byDate = new Map<string, number>();
  for (const row of rows) {
    const count = Number(row.count);
    if (!Number.isNaN(count)) byDate.set(row.date, count);
  }

  const chart: DailyEntry[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(today);
    day.setUTCDate(today.getUTCDate() - i);
    chart.push({
      date: day.toISOString().slice(0, 10),
      count: byDate.get(day.toISOString().slice(0, 10)) ?? 0,
    });
  }
  return chart;
}

@Injectable()
export class GetClientAnalyticsUseCase {
  private readonly logger = new StructuredLogger(
    GetClientAnalyticsUseCase.name,
  );

  constructor(
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly analyticsRepo: AnalyticsEventRepository,
    private readonly applicationRepo: ApplicationRepository,
    private readonly jobRepo: JobRepository,
    private readonly hireRatingRepo: HireRatingRepository,
  ) {}

  async execute(
    data: GetClientAnalyticsInput,
  ): Promise<IApiResponse<ClientAnalyticsData>> {
    try {
      const days = data.days ?? DEFAULT_CHART_DAYS;
      const profile = await this.clientProfileRepo.findByUserId(data.userId);

      if (!profile) {
        return ResponseBuilder.success(
          this.empty(days),
          "Client analytics retrieved successfully",
        );
      }

      const profileId = profile.id;
      const jobIds = await this.jobRepo.findIdsByClientProfile(profileId);

      const [
        totalJobs,
        jobViews,
        jobViewRows,
        appDayRows,
        statusRows,
        hires,
        timeToHire,
        costStats,
        jobsWithCost,
        ratings,
      ] = await Promise.all([
        this.jobRepo.countByClientId(profileId),
        this.analyticsRepo.countByTargetList(
          AnalyticsTargetType.JOB,
          AnalyticsEventType.JOB_VIEW,
          jobIds,
        ),
        this.analyticsRepo.countByDayForTargetList(
          AnalyticsTargetType.JOB,
          AnalyticsEventType.JOB_VIEW,
          jobIds,
          days,
        ),
        this.applicationRepo.countCreatedByDayForClientJobs(profileId, days),
        this.applicationRepo.countByStatusForClientJobs(profileId),
        this.applicationRepo.countAcceptedForClientJobs(profileId),
        this.applicationRepo.averageTimeToHireDays(profileId),
        this.jobRepo.costPerHireStats(profileId),
        this.jobRepo.countWithCost(profileId),
        this.hireRatingRepo.statsForClient(profileId),
      ]);

      const funnel = statusRows.map((row): StatusCountEntry => ({
        status: row.status,
        count: Number(row.count),
      }));
      const totalApplications = funnel.reduce(
        (sum, entry) => sum + entry.count,
        0,
      );

      const cost = Number(costStats.total_cost ?? 0);
      const costHires = Number(costStats.hires ?? 0);
      const costPerHire =
        costHires > 0 && cost > 0
          ? Math.round((cost / costHires) * 100) / 100
          : null;

      const result: ClientAnalyticsData = {
        total_jobs: totalJobs,
        job_views: jobViews,
        job_views_chart: fillChart(jobViewRows, days),
        total_applications: totalApplications,
        applications_chart: fillChart(appDayRows, days),
        application_rate: this.applicationRate(totalApplications, jobViews),
        hiring_funnel: funnel,
        hires,
        time_to_hire_days: timeToHire,
        cost_per_hire: costPerHire,
        cost_data_available: jobsWithCost > 0,
        quality_of_hire: ratings.average,
        ratings_count: ratings.count,
      };

      this.logger.debug("Client analytics computed", { profileId });

      return ResponseBuilder.success(
        result,
        "Client analytics retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get client analytics failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve client analytics",
      );
    }
  }

  private applicationRate(applications: number, views: number): number | null {
    if (views <= 0) return null;
    return Math.round((applications / views) * 1000) / 10;
  }

  private empty(days: number): ClientAnalyticsData {
    return {
      total_jobs: 0,
      job_views: 0,
      job_views_chart: fillChart([], days),
      total_applications: 0,
      applications_chart: fillChart([], days),
      application_rate: null,
      hiring_funnel: [],
      hires: 0,
      time_to_hire_days: null,
      cost_per_hire: null,
      cost_data_available: false,
      quality_of_hire: null,
      ratings_count: 0,
    };
  }
}
