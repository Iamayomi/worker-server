import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { PurchaseBadgeUseCase } from "./use-cases/purchase-badge.usecase";
import { VerifyBadgeCheckoutUseCase } from "./use-cases/verify-badge-checkout.usecase";
import { FinalizeBadgePaymentUseCase } from "./use-cases/finalize-badge-payment.usecase";
import { FailBadgePaymentUseCase } from "./use-cases/fail-badge-payment.usecase";
import { GetPublicBadgeUseCase } from "./use-cases/get-public-badge.usecase";

const useCases = [
  PurchaseBadgeUseCase,
  VerifyBadgeCheckoutUseCase,
  FinalizeBadgePaymentUseCase,
  FailBadgePaymentUseCase,
  GetPublicBadgeUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class UserBadgeModule {}
