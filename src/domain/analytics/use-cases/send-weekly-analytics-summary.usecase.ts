import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResendService } from "@/infrastructure/resend/resend.service";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { WeeklySummaryResult } from "../interface/analytics.interface";
import { GetTalentAnalyticsUseCase } from "./get-talent-analytics.usecase";
import { GetClientAnalyticsUseCase } from "./get-client-analytics.usecase";

const WEEK_DAYS = 7;

@Injectable()
export class SendWeeklyAnalyticsSummaryUseCase {
  private readonly logger = new StructuredLogger(
    SendWeeklyAnalyticsSummaryUseCase.name,
  );

  constructor(
    private readonly userRepo: UserRepository,
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly clientProfileRepo: ClientProfileRepository,
    private readonly getTalentAnalyticsUseCase: GetTalentAnalyticsUseCase,
    private readonly getClientAnalyticsUseCase: GetClientAnalyticsUseCase,
    private readonly resendService: ResendService,
  ) {}

  async execute(): Promise<IApiResponse<WeeklySummaryResult>> {
    try {
      const optedIn = await this.userRepo.findByAnalyticsOptIn();
      const userIds = optedIn.map(u => u.id);

      // Batch the profile lookups into two queries instead of two per user.
      const [talentProfiles, clientProfiles] = await Promise.all([
        this.talentProfileRepo.findByUserIds(userIds),
        this.clientProfileRepo.findByUserIds(userIds),
      ]);
      const talentIds = new Set(talentProfiles.map(p => p.user_id));
      const clientIds = new Set(clientProfiles.map(p => p.user_id));

      const results = await Promise.all(
        optedIn.map(async (user) => {
          try {
            let profileType: "talent" | "client" | "none";
            if (talentIds.has(user.id)) profileType = "talent";
            else if (clientIds.has(user.id)) profileType = "client";
            else profileType = "none";

            return await this.sendForUser(user.id, user.email, profileType);
          } catch (error) {
            this.logger.error("Weekly analytics summary failed for user", error, {
              userId: user.id,
              email: user.email,
            });
            return false;
          }
        }),
      );

      const sent = results.filter(Boolean).length;
      const failed = results.length - sent;

      this.logger.info("Weekly analytics summary run completed", {
        optedIn: optedIn.length,
        sent,
        failed,
      });

      return ResponseBuilder.success(
        { sent, opted_in: optedIn.length, failed },
        "Weekly analytics summary sent",
      );
    } catch (error) {
      this.logger.error("Send weekly analytics summary failed", error);
      return ResponseBuilder.internalError(
        "Failed to send weekly analytics summary",
      );
    }
  }

  private async sendForUser(
    userId: string,
    email: string,
    profileType: "talent" | "client" | "none",
  ): Promise<boolean> {
    if (profileType === "talent") {
      const result = await this.getTalentAnalyticsUseCase.execute({
        userId,
        days: WEEK_DAYS,
      });
      const metrics = result.data;
      if (!metrics) return false;

      const templateData = {
        name: email.split("@")[0] || "there",
        metric1Label: "Profile views",
        metric1Value: metrics.profile_views,
        metric2Label: "Resume downloads",
        metric2Value: metrics.resume_downloads,
        metric3Label: "Applications",
        metric3Value: metrics.total_applications,
        metric4Label: "Job matches",
        metric4Value: metrics.job_matches,
        insight:
          metrics.interview_rate != null
            ? `Your interview rate is ${metrics.interview_rate}%.`
            : "Check your dashboard for a full breakdown.",
      };

      const response = await this.resendService.sendEmail({
        to: email,
        template: "weekly-analytics-summary",
        templateData,
      });
      return response.success;
    }

    if (profileType === "client") {
      const result = await this.getClientAnalyticsUseCase.execute({
        userId,
        days: WEEK_DAYS,
      });
      const metrics = result.data;
      if (!metrics) return false;

      const templateData = {
        name: email.split("@")[0] || "there",
        metric1Label: "Job views",
        metric1Value: metrics.job_views,
        metric2Label: "Applications",
        metric2Value: metrics.total_applications,
        metric3Label: "Hires",
        metric3Value: metrics.hires,
        metric4Label: "Time to hire (days)",
        metric4Value: metrics.time_to_hire_days ?? "—",
        insight:
          metrics.application_rate != null
            ? `Your application rate is ${metrics.application_rate}%.`
            : "Check your dashboard for a full breakdown.",
      };

      const response = await this.resendService.sendEmail({
        to: email,
        template: "weekly-analytics-summary",
        templateData,
      });
      return response.success;
    }

    this.logger.debug("User has no talent or client profile, skipping", {
      userId,
    });
    return false;
  }
}
