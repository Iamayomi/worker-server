import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { PlanType, FeatureType } from "@/common";
import { PlanLimits } from "../interface/plan.interface";
import {
  getPlanLimits,
  planMeetsOrExceeds,
} from "../policies/subscription.policy";

export interface PlanEntitlement {
  effectivePlan: PlanType;
  limits: PlanLimits;
  isActive: boolean;
}

/**
 * PlanGuardUseCase
 * Determines a user's effective plan from their active subscription and
 * exposes the feature limits + entitlement checks. Any domain module
 * (billing, interviews, google-calendar, gmail) can inject it to gate premium
 * features by plan.
 */
@Injectable()
export class PlanGuardUseCase {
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
    const upgradeTarget = required;
    return `${featureLabel} requires the ${upgradeTarget} plan. Please upgrade to continue.`;
  }

  /**
   * Returns null when the user has the feature enabled; otherwise returns a
   * user-facing message describing the upgrade needed.
   */
  async requireFeature(
    userId: string,
    feature: FeatureType,
    featureLabel: string,
  ): Promise<string | null> {
    const entitlement = await this.getEntitlement(userId);
    const value = entitlement.limits[feature];
    if (typeof value === "boolean" && value) {
      return null;
    }
    const requiredPlan = this.getMinimumPlanForFeature(feature);
    return `${featureLabel} requires the ${requiredPlan} plan. Please upgrade to continue.`;
  }

  private getMinimumPlanForFeature(feature: FeatureType): PlanType {
    const plans: PlanType[] = [
      PlanType.FREE,
      PlanType.STARTER,
      PlanType.PRO,
      PlanType.ENTERPRISE,
    ];
    for (const plan of plans) {
      const limits = getPlanLimits(plan);
      if (limits[feature] === true) {
        return plan;
      }
    }
    return PlanType.ENTERPRISE;
  }
}
