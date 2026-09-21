import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { PlanGuardUseCase } from "@/domain/subscription/use-cases/plan-guard.usecase";
import {
  SubscriptionResponse,
  SubscriptionData,
} from "../interface/subscription.interface";

@Injectable()
export class GetSubscriptionUseCase {
  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly planGuard: PlanGuardUseCase,
  ) {}

  async execute(userId: string): Promise<IApiResponse<SubscriptionResponse>> {
    try {
      const entitlement = await this.planGuard.getEntitlement(userId);
      const sub = await this.subscriptionRepo.findActiveByUserId(userId);

      let subscription: SubscriptionData | null = null;
      if (sub) {
        subscription = sub.toJSON();
      }

      return ResponseBuilder.success(
        {
          subscription,
          effectivePlan: entitlement.effectivePlan,
          limits: entitlement.limits,
        },
        "Subscription retrieved",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to retrieve subscription");
    }
  }
}
