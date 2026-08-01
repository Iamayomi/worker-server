import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ReferralRepository } from "@/infrastructure/database/referral/referral.repository";
import { EnvironmentConfig } from "@/config";
import { GetReferralSummaryDto } from "@/presentation/referral/dto";
import { ReferralSummaryData } from "../interface/referral.interface";

/**
 * GetReferralSummaryUseCase
 * Aggregates referral analytics for a user: their referral code, share URL,
 * referral counts by status, a 30-day time series, and the referred list.
 */
@Injectable()
export class GetReferralSummaryUseCase {
  private readonly logger = new StructuredLogger(
    GetReferralSummaryUseCase.name,
  );

  constructor(
    private readonly referralRepo: ReferralRepository,
    private readonly userRepo: UserRepository,
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {}

  async execute(
    data: GetReferralSummaryDto,
  ): Promise<IApiResponse<ReferralSummaryData>> {
    try {
      const user = await this.userRepo.findByIdDomain(data.userId);
      const referralCode =
        user?.referral_code ||
        (await this.userRepo.generateUniqueReferralCode());

      const frontendUrl =
        this.configService.get("app.frontend_url", { infer: true }) ||
        "http://localhost:3000";
      const shareUrl = `${frontendUrl}/register?ref=${referralCode}`;

      const [counts, referred, timeSeries] = await Promise.all([
        this.referralRepo.countGroupedByStatus(data.userId),
        this.referralRepo.listByPartner(data.userId),
        this.referralRepo.countByDay(data.userId, 30),
      ]);

      return ResponseBuilder.success(
        {
          referral_code: referralCode,
          share_url: shareUrl,
          totals: {
            total: referred.length,
            pending: counts.pending,
            active: counts.active,
            completed: counts.completed,
            cancelled: counts.cancelled,
          },
          time_series: timeSeries,
          referred,
        },
        "Referral summary retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get referral summary failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve referral summary",
      );
    }
  }
}
