import { Module } from "@nestjs/common";
import { ApplyReferralUseCase } from "./use-cases/apply-referral.usecase";
import { MarkReferredProfileCompleteUseCase } from "./use-cases/mark-referred-profile-complete.usecase";
import { GetReferralSummaryUseCase } from "./use-cases/get-referral-summary.usecase";

const useCases = [
  ApplyReferralUseCase,
  MarkReferredProfileCompleteUseCase,
  GetReferralSummaryUseCase,
];

@Module({
  providers: [...useCases],
  exports: [...useCases],
})
export class ReferralModule {}
