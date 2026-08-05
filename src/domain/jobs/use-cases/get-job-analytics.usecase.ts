import { Injectable } from "@nestjs/common";
import { JobStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  JobAnalyticsData,
  StatusCountEntry,
  DailyActivityEntry,
} from "../interface/job.interface";

const DEFAULT_CHART_DAYS = 14;

export interface GetJobAnalyticsInput {
  userId: string;
  days?: number;
  status?: JobStatus;
  scope?: "mine";
}

function sumCounts(
  rows: { status: string; count: string }[],
): StatusCountEntry[] {
  return rows.map((row) => ({
    status: row.status,
    count: Number(row.count),
  }));
}

function fillChart(
  rows: { date: string; count: string }[],
  days: number,
): DailyActivityEntry[] {
  const byDate = new Map<string, number>();
  for (const row of rows) {
    const count = Number(row.count);
    if (!Number.isNaN(count)) byDate.set(row.date, count);
  }

  const chart: DailyActivityEntry[] = [];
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

@Injectable()
export class GetJobAnalyticsUseCase {
  private readonly logger = new StructuredLogger(GetJobAnalyticsUseCase.name);

  constructor(
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly jobRepo: JobRepository,
    private readonly applicationRepo: ApplicationRepository,
  ) {}

  async execute(
    data: GetJobAnalyticsInput,
  ): Promise<IApiResponse<JobAnalyticsData>> {
    try {
      const days = data.days ?? DEFAULT_CHART_DAYS;
      const status = data.status;
      const profile = await this.clientProfileRepo.findByUserId(data.userId);

      if (data.scope === "mine") {
        if (!profile) {
          return ResponseBuilder.success(
            {
              total_jobs: 0,
              jobs_by_status: [],
              total_applications: 0,
              applications_by_status: [],
              applications_chart: fillChart([], days),
            },
            "Job analytics retrieved successfully",
          );
        }
        return this.buildClientAnalytics(profile.id, days, status);
      }

      if (profile) {
        return this.buildClientAnalytics(profile.id, days, status);
      }

      const [jobStatusRows, appStatusRows, appDayRows, jobDayRows] =
        await Promise.all([
          this.jobRepo.countByStatus(status),
          this.applicationRepo.countByStatus(status),
          this.applicationRepo.countCreatedByDay(days, status),
          this.jobRepo.countCreatedByDay(days, status),
        ]);

      const jobsByStatus = sumCounts(jobStatusRows);
      const applicationsByStatus = sumCounts(appStatusRows);
      const totalJobs = jobsByStatus.reduce((sum, s) => sum + s.count, 0);
      const totalApplications = applicationsByStatus.reduce(
        (sum, s) => sum + s.count,
        0,
      );

      return ResponseBuilder.success(
        {
          total_jobs: totalJobs,
          jobs_by_status: jobsByStatus,
          total_applications: totalApplications,
          applications_by_status: applicationsByStatus,
          applications_chart: fillChart(appDayRows, days),
          jobs_chart: fillChart(jobDayRows, days),
        },
        "Job analytics retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get job analytics failed", error);
      return ResponseBuilder.internalError("Failed to retrieve job analytics");
    }
  }

  private async buildClientAnalytics(
    profileId: string,
    days: number,
    status?: JobStatus,
  ): Promise<IApiResponse<JobAnalyticsData>> {
    const [jobStatusRows, appStatusRows, appDayRows] = await Promise.all([
      this.jobRepo.countByStatusForClient(profileId, status),
      this.applicationRepo.countByStatusForClientJobs(profileId, status),
      this.applicationRepo.countCreatedByDayForClientJobs(
        profileId,
        days,
        status,
      ),
    ]);

    const jobsByStatus = sumCounts(jobStatusRows);
    const applicationsByStatus = sumCounts(appStatusRows);
    const totalJobs = jobsByStatus.reduce((sum, s) => sum + s.count, 0);
    const totalApplications = applicationsByStatus.reduce(
      (sum, s) => sum + s.count,
      0,
    );

    return ResponseBuilder.success(
      {
        total_jobs: totalJobs,
        jobs_by_status: jobsByStatus,
        total_applications: totalApplications,
        applications_by_status: applicationsByStatus,
        applications_chart: fillChart(appDayRows, days),
      },
      "Job analytics retrieved successfully",
    );
  }
}
