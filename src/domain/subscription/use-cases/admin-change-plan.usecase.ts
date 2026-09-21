import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { PlanType, SubscriptionStatus, BillingInterval } from "@/common";
import { getPlanPrice } from "../policies/subscription.policy";
import { Subscription } from "../entities/subscription.entity";
import { AdminChangePlanData } from "../interface/admin-subscription.interface";

export interface AdminChangePlanInput {
  subscriptionId: string;
  plan: PlanType;
  interval: BillingInterval;
}

@Injectable()
export class AdminChangePlanUseCase {
  constructor(private readonly subscriptionRepo: SubscriptionRepository) {}

  async execute(
    input: AdminChangePlanInput,
  ): Promise<IApiResponse<AdminChangePlanData>> {
    try {
      const sub = await this.subscriptionRepo.findDomainById(
        input.subscriptionId,
      );
      if (!sub || !sub.id) {
        return ResponseBuilder.notFound("Subscription not found");
      }

      const price = getPlanPrice(input.plan, input.interval);

      const updated = Subscription.create({
        ...sub.snapshot(),
        plan: input.plan,
        interval: input.interval,
        amount: price.amount,
        currency: price.currency,
        status: SubscriptionStatus.ACTIVE,
        cancel_at_period_end: false,
        cancelled_at: null,
      });

      await this.subscriptionRepo.updateFromPersistence(sub.id, updated);

      return ResponseBuilder.success(
        {
          id: sub.id,
          plan: input.plan,
          interval: input.interval,
          amount: price.amount,
          currency: price.currency,
        },
        "Plan updated",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to change plan");
    }
  }
}
