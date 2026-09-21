import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { UserBadgeModule } from "@/domain/user-badge/user-badge.module";
import { InitCheckoutUseCase } from "./use-cases/init-checkout.usecase";
import { VerifyCheckoutUseCase } from "./use-cases/verify-checkout.usecase";
import { HandleWebhookUseCase } from "./use-cases/handle-webhook.usecase";
import { ListInvoicesUseCase } from "./use-cases/list-invoices.usecase";
import { ListAdminInvoicesUseCase } from "./use-cases/list-admin-invoices.usecase";
import { GetAdminBillingSummaryUseCase } from "./use-cases/get-admin-billing-summary.usecase";

const useCases = [
  InitCheckoutUseCase,
  VerifyCheckoutUseCase,
  HandleWebhookUseCase,
  ListInvoicesUseCase,
  ListAdminInvoicesUseCase,
  GetAdminBillingSummaryUseCase,
];

@Module({
  imports: [InfrastructureModule, UserBadgeModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class BillingModule {}
