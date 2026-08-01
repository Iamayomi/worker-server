import { Injectable } from "@nestjs/common";
import { ReferralStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ReferralRepository } from "@/infrastructure/database/referral/referral.repository";
import { MarkReferredProfileCompleteDto } from "@/presentation/referral/dto";
import { MarkReferredProfileCompleteData } from "../interface/referral.interface";

/**
 * MarkReferredProfileCompleteUseCase
 * Marks a referral as ACTIVE once the referred user completes their profile.
 * This is the conversion event for analytics.
 */
@Injectable()
export class MarkReferredProfileCompleteUseCase {
  private readonly logger = new StructuredLogger(
    MarkReferredProfileCompleteUseCase.name,
  );

  constructor(private readonly referralRepo: ReferralRepository) {}

  async execute(
    data: MarkReferredProfileCompleteDto,
  ): Promise<IApiResponse<MarkReferredProfileCompleteData>> {
    try {
      const referral = await this.referralRepo.findPendingByReferredUserId(
        data.userId,
      );
      if (!referral) {
        return ResponseBuilder.success({ updated: false });
      }

      await this.referralRepo.updateById(referral.id, {
        status: ReferralStatus.ACTIVE,
      });

      this.logger.info("Referred profile marked complete", {
        referralId: referral.id,
        referredUserId: data.userId,
      });

      return ResponseBuilder.success(
        { updated: true },
        "Referred profile marked complete",
      );
    } catch (error) {
      this.logger.error("Mark referred profile complete failed", error);
      return ResponseBuilder.internalError(
        "Failed to mark referred profile complete",
      );
    }
  }
}
