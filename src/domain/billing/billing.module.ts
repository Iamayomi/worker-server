import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { GetSubscriptionUseCase } from "./use-cases/get-subscription.usecase";
import { InitCheckoutUseCase } from "./use-cases/init-checkout.usecase";
import { CancelSubscriptionUseCase } from "./use-cases/cancel-subscription.usecase";
import { ListInvoicesUseCase } from "./use-cases/list-invoices.usecase";
import { HandleWebhookUseCase } from "./use-cases/handle-webhook.usecase";
import { GetBillingUsageUseCase } from "./use-cases/get-billing-usage.usecase";
import { ActivateTrialUseCase } from "./use-cases/activate-trial.usecase";
import { ListPlansUseCase } from "./use-cases/list-plans.usecase";
import { VerifyCheckoutUseCase } from "./use-cases/verify-checkout.usecase";
import { ResumeSubscriptionUseCase } from "./use-cases/resume-subscription.usecase";
import { SendRenewalRemindersUsecase } from "./use-cases/send-renewal-reminders.usecase";

const useCases = [
  GetSubscriptionUseCase,
  InitCheckoutUseCase,
  CancelSubscriptionUseCase,
  ListInvoicesUseCase,
  HandleWebhookUseCase,
  GetBillingUsageUseCase,
  ActivateTrialUseCase,
  ListPlansUseCase,
  VerifyCheckoutUseCase,
  ResumeSubscriptionUseCase,
  SendRenewalRemindersUsecase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class BillingModule {}
