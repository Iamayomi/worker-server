import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { GetSubscriptionUseCase } from "./use-cases/get-subscription.usecase";
import { ActivateTrialUseCase } from "./use-cases/activate-trial.usecase";
import { CancelSubscriptionUseCase } from "./use-cases/cancel-subscription.usecase";
import { ResumeSubscriptionUseCase } from "./use-cases/resume-subscription.usecase";
import { ListPlansUseCase } from "./use-cases/list-plans.usecase";
import { GetSubscriptionUsageUseCase } from "./use-cases/get-subscription-usage.usecase";
import { ListAdminSubscriptionsUseCase } from "./use-cases/list-admin-subscriptions.usecase";
import { AdminCancelSubscriptionUseCase } from "./use-cases/admin-cancel-subscription.usecase";
import { AdminResumeSubscriptionUseCase } from "./use-cases/admin-resume-subscription.usecase";
import { AdminChangePlanUseCase } from "./use-cases/admin-change-plan.usecase";
import { AdminCreateSubscriptionUseCase } from "./use-cases/admin-create-subscription.usecase";
import { AdminUpdateSubscriptionUseCase } from "./use-cases/admin-update-subscription.usecase";
import { PlanGuardUseCase } from "./use-cases/plan-guard.usecase";

const useCases = [
  GetSubscriptionUseCase,
  ActivateTrialUseCase,
  CancelSubscriptionUseCase,
  ResumeSubscriptionUseCase,
  ListPlansUseCase,
  GetSubscriptionUsageUseCase,
  ListAdminSubscriptionsUseCase,
  AdminCancelSubscriptionUseCase,
  AdminResumeSubscriptionUseCase,
  AdminChangePlanUseCase,
  AdminCreateSubscriptionUseCase,
  AdminUpdateSubscriptionUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases, PlanGuardUseCase],
  exports: [...useCases, PlanGuardUseCase],
})
export class SubscriptionModule {}
