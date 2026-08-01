import { Injectable } from "@nestjs/common";
import { ReferralStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { ReferralRepository } from "@/infrastructure/database/referral/referral.repository";
import { ApplyReferralDto } from "@/presentation/referral/dto";
import { ApplyReferralData } from "../interface/referral.interface";

/**
 * ApplyReferralUseCase
 * Records a referral when a new user signs up with a referral code.
 * Silently ignores invalid codes so signup is never blocked.
 */
@Injectable()
export class ApplyReferralUseCase {
  private readonly logger = new StructuredLogger(ApplyReferralUseCase.name);

  constructor(
    private readonly referralRepo: ReferralRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async execute(
    data: ApplyReferralDto,
  ): Promise<IApiResponse<ApplyReferralData>> {
    try {
      const { referralCode, referredUserId, referredEmail } = data;

      if (!referralCode) {
        return ResponseBuilder.success({ applied: false });
      }
      const code = referralCode.trim().toUpperCase();
      if (!code) {
        return ResponseBuilder.success({ applied: false });
      }

      const referrer = await this.userRepo.findByReferralCode(code);
      if (!referrer) {
        return ResponseBuilder.success({ applied: false });
      }
      if (referrer.id === referredUserId) {
        return ResponseBuilder.success({ applied: false });
      }

      const existing =
        await this.referralRepo.findByReferredEmail(referredEmail);
      if (existing) {
        return ResponseBuilder.success({ applied: false });
      }

      await this.referralRepo.create({
        partner_id: referrer.id,
        referred_user_id: referredUserId,
        referred_email: referredEmail,
        status: ReferralStatus.PENDING,
        commission: 0,
      });

      this.logger.info("Referral applied", {
        referrerId: referrer.id,
        referredUserId,
      });

      return ResponseBuilder.success(
        { applied: true },
        "Referral applied successfully",
      );
    } catch (error) {
      this.logger.error("Apply referral failed", error);
      return ResponseBuilder.success({ applied: false });
    }
  }
}
