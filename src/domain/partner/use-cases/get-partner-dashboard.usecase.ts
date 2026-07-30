import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ReferralRepository } from "@/infrastructure/database/referral/referral.repository";
import { PartnerDashboardData } from "../interface/partner.interface";

interface PartnerDashboardInput {
  userId: string;
}

@Injectable()
export class GetPartnerDashboardUseCase {
  private readonly logger = new StructuredLogger(GetPartnerDashboardUseCase.name);

  constructor(
    private readonly referralRepo: ReferralRepository,
  ) {}

  async execute(data: PartnerDashboardInput): Promise<IApiResponse<PartnerDashboardData>> {
    try {
      const [totalReferrals, activeReferrals, earnings] = await Promise.all([
        this.referralRepo.countByPartner(data.userId),
        this.referralRepo.countActiveByPartner(data.userId),
        this.referralRepo.sumCommissionByPartner(data.userId),
      ]);

      return ResponseBuilder.success({
        total_referrals: totalReferrals,
        active_referrals: activeReferrals,
        earnings,
      }, "Partner dashboard retrieved successfully");
    } catch (error) {
      this.logger.error("Get partner dashboard failed", error);
      return ResponseBuilder.internalError("Failed to retrieve partner dashboard");
    }
  }
}
