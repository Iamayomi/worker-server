import { PlanType, SubscriptionStatus } from "@/common";
import { Subscription } from "./entities/subscription.entity";

/**
 * TrialConfiguration
 * Length of the free Pro trial for new clients, in days.
 */
export const TRIAL_DURATION_DAYS = 14;

/**
 * PlanLimit
 * Per-plan feature/allowance limits.
 */
export interface PlanLimit {
  maxActiveJobs: number;
  maxRecruiterSeats: number;
  allowsBoost: boolean;
  allowsJobAlertDistribution: boolean;
  pricePerMonthNgn: number;
}

/**
 * PLAN_LIMITS
 * Defines limits and pricing for each subscription tier.
 * Free = 1 active job; Pro = 10; Enterprise = unlimited.
 */
export const PLAN_LIMITS: Record<PlanType, PlanLimit> = {
  [PlanType.FREE]: {
    maxActiveJobs: 1,
    maxRecruiterSeats: 0,
    allowsBoost: false,
    allowsJobAlertDistribution: false,
    pricePerMonthNgn: 0,
  },
  [PlanType.PRO]: {
    maxActiveJobs: 10,
    maxRecruiterSeats: 1,
    allowsBoost: true,
    allowsJobAlertDistribution: true,
    pricePerMonthNgn: 10000,
  },
  [PlanType.ENTERPRISE]: {
    maxActiveJobs: Infinity,
    maxRecruiterSeats: 10,
    allowsBoost: true,
    allowsJobAlertDistribution: true,
    pricePerMonthNgn: 50000,
  },
};

/**
 * PlanPolicy
 * Helpers to inspect a subscription and decide entitlements.
 */
export class PlanPolicy {
  /**
   * Determines the effective plan for a subscription. Any non-active,
   * non-trialing subscription is treated as FREE.
   */
  static effectivePlan(subscription: Subscription | null): PlanType {
    if (!subscription) return PlanType.FREE;
    if (
      subscription.status !== SubscriptionStatus.ACTIVE &&
      subscription.status !== SubscriptionStatus.TRIALING
    ) {
      return PlanType.FREE;
    }
    return subscription.plan;
  }

  /**
   * Returns the plan limits for the effective plan of a subscription.
   */
  static limitsFor(subscription: Subscription | null): PlanLimit {
    return PLAN_LIMITS[PlanPolicy.effectivePlan(subscription)];
  }

  /**
   * Whether a subscription grants access to a given feature / allowance.
   */
  static canPostJob(
    subscription: Subscription | null,
    activeJobCount: number,
  ): boolean {
    const { maxActiveJobs } = PlanPolicy.limitsFor(subscription);
    return activeJobCount < maxActiveJobs;
  }

  static maxActiveJobs(subscription: Subscription | null): number {
    return PlanPolicy.limitsFor(subscription).maxActiveJobs;
  }
}
