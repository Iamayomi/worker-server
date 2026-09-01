import { Module } from "@nestjs/common";
import { FlutterwaveModule } from "@/infrastructure/flutterwave/flutterwave.module";
import { GetSubscriptionUseCase } from "./use-cases/get-subscription.usecase";
import { InitCheckoutUseCase } from "./use-cases/init-checkout.usecase";
import { CancelSubscriptionUseCase } from "./use-cases/cancel-subscription.usecase";
import { HandleSubscriptionWebhookUseCase } from "./use-cases/handle-subscription-webhook.usecase";
import { ActivateTrialUseCase } from "./use-cases/activate-trial.usecase";
import { ListInvoicesUseCase } from "./use-cases/list-invoices.usecase";
import { PlanPolicy } from "./plan-policy";

const useCases = [
  GetSubscriptionUseCase,
  InitCheckoutUseCase,
  CancelSubscriptionUseCase,
  HandleSubscriptionWebhookUseCase,
  ActivateTrialUseCase,
  ListInvoicesUseCase,
];

@Module({
  imports: [FlutterwaveModule],
  providers: [...useCases, PlanPolicy],
  exports: [...useCases],
})
export class BillingModule {}
