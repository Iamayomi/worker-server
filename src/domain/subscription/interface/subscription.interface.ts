import { PlanType, SubscriptionStatus } from "@/common";
import { PlanLimits } from "./plan.interface";

/**
 * A user's active subscription (or null when on the free plan).
 */
export interface SubscriptionData {
  id: string;
  plan: PlanType;
  status: SubscriptionStatus;
  amount: number | null;
  currency: string;
  nextDueDate: Date | null;
  trialEndsAt: Date | null;
  cancelAtPeriodEnd: boolean;
  cancelledAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Aggregated subscription status returned by GET /billing.
 */
export interface SubscriptionResponse {
  subscription: SubscriptionData | null;
  effectivePlan: PlanType;
  limits: PlanLimits;
}
