import { Module } from "@nestjs/common";
import { ApplyReferralUseCase } from "./use-cases/apply-referral.usecase";
import { MarkReferredProfileCompleteUseCase } from "./use-cases/mark-referred-profile-complete.usecase";
import { GetReferralSummaryUseCase } from "./use-cases/get-referral-summary.usecase";
import { ListAllReferralsUseCase } from "./use-cases/list-all-referrals.usecase";
import { UpdateReferralStatusUseCase } from "./use-cases/update-referral-status.usecase";

const useCases = [
  ApplyReferralUseCase,
  MarkReferredProfileCompleteUseCase,
  GetReferralSummaryUseCase,
  ListAllReferralsUseCase,
  UpdateReferralStatusUseCase,
];

@Module({
  providers: [...useCases],
  exports: [...useCases],
})
export class ReferralModule {}
