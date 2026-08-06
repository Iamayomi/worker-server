import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AnalyticsEventRepository } from "@/infrastructure/database/analytics/analytics-event.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AnalyticsEventType, AnalyticsTargetType } from "@/common";
import {
  TalentAnalyticsData,
  DailyEntry,
  StatusCountEntry,
  PlatformAverages,
} from "../interface/analytics.interface";

const DEFAULT_CHART_DAYS = 30;

export interface GetTalentAnalyticsInput {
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

function rate(numerator: number, denominator: number): number | null {
  return denominator > 0
    ? Math.round((numerator / denominator) * 1000) / 10
    : null;
}

@Injectable()
export class GetTalentAnalyticsUseCase {
  private readonly logger = new StructuredLogger(
    GetTalentAnalyticsUseCase.name,
  );

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly analyticsRepo: AnalyticsEventRepository,
    private readonly applicationRepo: ApplicationRepository,
    private readonly jobRepo: JobRepository,
  ) {}

  async execute(
    data: GetTalentAnalyticsInput,
  ): Promise<IApiResponse<TalentAnalyticsData>> {
    try {
      const days = data.days ?? DEFAULT_CHART_DAYS;
      const talent = await this.talentProfileRepo.findByUserId(data.userId);

      if (!talent) {
        return ResponseBuilder.success(
          this.empty(days),
          "Talent analytics retrieved successfully",
        );
      }

      const profileId = talent.id;

      const [
        profileViews,
        resumeDownloads,
        profileViewRows,
        resumeDownloadRows,
        talentStats,
        statusRows,
        appDayRows,
        jobMatches,
        platformAverages,
      ] = await Promise.all([
        this.analyticsRepo.countByTarget(
          AnalyticsTargetType.TALENT_PROFILE,
          profileId,
          AnalyticsEventType.PROFILE_VIEW,
        ),
        this.analyticsRepo.countByTarget(
          AnalyticsTargetType.TALENT_PROFILE,
          profileId,
          AnalyticsEventType.RESUME_DOWNLOAD,
        ),
        this.analyticsRepo.countByDay(
          AnalyticsTargetType.TALENT_PROFILE,
          profileId,
          AnalyticsEventType.PROFILE_VIEW,
          days,
        ),
        this.analyticsRepo.countByDay(
          AnalyticsTargetType.TALENT_PROFILE,
          profileId,
          AnalyticsEventType.RESUME_DOWNLOAD,
          days,
        ),
        this.applicationRepo.getTalentApplicationStats(profileId),
        this.applicationRepo.countByStatusForTalent(profileId),
        this.applicationRepo.countCreatedByDayForTalent(profileId, days),
        this.jobRepo.recommendForTalent({
          skills: talent.skills,
          workPreference: talent.work_preference,
          employmentType: talent.employment_type,
          yearsOfExperience: talent.years_of_experience,
          page: 1,
          limit: 1,
        }),
        this.platformAverages(),
      ]);

      const stats = talentStats[0];
      const total = Number(stats?.total ?? 0);
      const responded = Number(stats?.responded ?? 0);
      const interviewed = Number(stats?.interviewed ?? 0);

      const result: TalentAnalyticsData = {
        profile_views: profileViews,
        profile_views_chart: fillChart(profileViewRows, days),
        resume_downloads: resumeDownloads,
        resume_downloads_chart: fillChart(resumeDownloadRows, days),
        job_matches: jobMatches.total,
        total_applications: total,
        applications_by_status: statusRows.map((row): StatusCountEntry => ({
          status: row.status,
          count: Number(row.count),
        })),
        applications_chart: fillChart(appDayRows, days),
        interview_rate: rate(interviewed, total),
        response_rate: rate(responded, total),
        platform_averages: platformAverages,
      };

      this.logger.debug("Talent analytics computed", { profileId, total });

      return ResponseBuilder.success(
        result,
        "Talent analytics retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get talent analytics failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve talent analytics",
      );
    }
  }

  private async platformAverages(): Promise<PlatformAverages> {
    const [avgViews, avgDownloads, allTalents] = await Promise.all([
      this.analyticsRepo.averagePerTarget(
        AnalyticsTargetType.TALENT_PROFILE,
        AnalyticsEventType.PROFILE_VIEW,
      ),
      this.analyticsRepo.averagePerTarget(
        AnalyticsTargetType.TALENT_PROFILE,
        AnalyticsEventType.RESUME_DOWNLOAD,
      ),
      this.applicationRepo.getTalentApplicationStats(),
    ]);

    let avgApplications = 0;
    let interviewSum = 0;
    let responseSum = 0;
    let withApplications = 0;
    for (const row of allTalents) {
      const total = Number(row.total);
      avgApplications += total;
      const interviewed = Number(row.interviewed);
      const responded = Number(row.responded);
      if (total > 0) {
        interviewSum += interviewed / total;
        responseSum += responded / total;
        withApplications += 1;
      }
    }
    const count = allTalents.length;
    return {
      avg_profile_views: this.round(avgViews),
      avg_resume_downloads: this.round(avgDownloads),
      avg_applications: count > 0 ? this.round(avgApplications / count) : 0,
      avg_interview_rate:
        withApplications > 0
          ? this.round(interviewSum / withApplications)
          : null,
      avg_response_rate:
        withApplications > 0
          ? this.round(responseSum / withApplications)
          : null,
    };
  }

  private round(value: number): number {
    return Math.round(value * 10) / 10;
  }

  private empty(days: number): TalentAnalyticsData {
    return {
      profile_views: 0,
      profile_views_chart: fillChart([], days),
      resume_downloads: 0,
      resume_downloads_chart: fillChart([], days),
      job_matches: 0,
      total_applications: 0,
      applications_by_status: [],
      applications_chart: fillChart([], days),
      interview_rate: null,
      response_rate: null,
      platform_averages: {
        avg_profile_views: 0,
        avg_resume_downloads: 0,
        avg_applications: 0,
        avg_interview_rate: null,
        avg_response_rate: null,
      },
    };
  }
}
