import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { PlanType } from "@/common";
import { PlanLimits } from "@/domain/billing/interface/billing.interface";
import {
  getPlanLimits,
  planMeetsOrExceeds,
} from "@/domain/billing/plan-limits";

export interface PlanEntitlement {
  effectivePlan: PlanType;
  limits: PlanLimits;
  isActive: boolean;
}

/**
 * PlanGuardService
 * Determines a user's effective plan from their active subscription and
 * exposes the feature limits + entitlement checks. Lives in infrastructure so
 * any domain module (billing, interviews, google-calendar, gmail) can inject
 * it to gate premium features by plan.
 */
@Injectable()
export class PlanGuardService {
  constructor(private readonly subscriptionRepo: SubscriptionRepository) {}

  async getEffectivePlan(userId: string): Promise<PlanType> {
    const sub = await this.subscriptionRepo.findActiveByUserId(userId);
    if (!sub) return PlanType.FREE;
    return sub.plan;
  }

  async getEntitlement(userId: string): Promise<PlanEntitlement> {
    const sub = await this.subscriptionRepo.findActiveByUserId(userId);
    const isActive = !!sub;
    const effectivePlan = sub ? sub.plan : PlanType.FREE;
    return {
      effectivePlan,
      limits: getPlanLimits(effectivePlan),
      isActive,
    };
  }

  async hasPlan(userId: string, required: PlanType): Promise<boolean> {
    const effective = await this.getEffectivePlan(userId);
    return planMeetsOrExceeds(effective, required);
  }

  async hasFeature(
    userId: string,
    feature: keyof PlanLimits,
  ): Promise<boolean> {
    const entitlement = await this.getEntitlement(userId);
    const value = entitlement.limits[feature];
    return typeof value === "boolean" ? value : false;
  }

  /**
   * Returns null when the user is entitled to `required`; otherwise returns a
   * user-facing message describing the upgrade needed.
   */
  async requirePlan(
    userId: string,
    required: PlanType,
    featureLabel: string,
  ): Promise<string | null> {
    const entitlement = await this.getEntitlement(userId);
    if (planMeetsOrExceeds(entitlement.effectivePlan, required)) {
      return null;
    }
    const upgradeTarget =
      required === PlanType.ENTERPRISE ? PlanType.ENTERPRISE : PlanType.PRO;
    return `${featureLabel} requires the ${upgradeTarget} plan. Please upgrade to continue.`;
  }
}
