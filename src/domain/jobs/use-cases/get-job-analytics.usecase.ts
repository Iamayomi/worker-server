import { Injectable } from "@nestjs/common";
import { JobStatus, ApplicationStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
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
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Client", "userId"));
      }

      const [jobStatusRows, appStatusRows, appDayRows] = await Promise.all([
        this.jobRepo.countByStatusForClient(profile.id, status),
        this.applicationRepo.countByStatusForClientJobs(profile.id, status),
        this.applicationRepo.countCreatedByDayForClientJobs(
          profile.id,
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
    } catch (error) {
      this.logger.error("Get job analytics failed", error);
      return ResponseBuilder.internalError("Failed to retrieve job analytics");
    }
  }
}
