import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  ApplicationAnalyticsData,
} from "../interface/application.interface";

const DEFAULT_CHART_DAYS = 14;

function sumCounts(rows: { status: string; count: string }[]) {
  return rows.map(row => ({
    status: row.status,
    count: Number(row.count),
  }));
}

function fillChart(rows: { date: string; count: string }[], days: number) {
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

@Injectable()
export class GetApplicationAnalyticsUseCase {
  private readonly logger = new StructuredLogger(
    GetApplicationAnalyticsUseCase.name,
  );

  constructor(
    private readonly applicationRepo: ApplicationRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
  ) {}

  async execute(data: {
    userId: string;
    days?: number;
  }): Promise<IApiResponse<ApplicationAnalyticsData>> {
    try {
      const days = data.days ?? DEFAULT_CHART_DAYS;

      const [talentProfile, clientProfile] = await Promise.all([
        this.talentProfileRepo.findByUserId(data.userId),
        this.clientProfileRepo.findByUserId(data.userId),
      ]);

      const [statusRows, dayRows] =
        talentProfile || clientProfile
          ? await Promise.all([
              talentProfile
                ? this.applicationRepo.countByStatusForTalent(talentProfile.id)
                : this.applicationRepo.countByStatusForClientJobs(
                    clientProfile.id,
                  ),
              talentProfile
                ? this.applicationRepo.countCreatedByDayForTalent(
                    talentProfile.id,
                    days,
                  )
                : this.applicationRepo.countCreatedByDayForClientJobs(
                    clientProfile.id,
                    days,
                  ),
            ])
          : [[], []];

      const applicationsByStatus = sumCounts(statusRows);
      const totalApplications = applicationsByStatus.reduce(
        (sum, s) => sum + s.count,
        0,
      );

      return ResponseBuilder.success(
        {
          total_applications: totalApplications,
          applications_by_status: applicationsByStatus,
          applications_chart: fillChart(dayRows, days),
        },
        "Application analytics retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get application analytics failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve application analytics",
      );
    }
  }
}
