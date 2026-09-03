import { PlanType, SubscriptionStatus } from "@/common";

export interface SubscriptionProps {
  id?: string;
  user_id: string;
  plan: PlanType;
  status: SubscriptionStatus;
  subscriber_id?: string | null;
  plan_token?: string | null;
  amount?: number | null;
  currency?: string;
  next_due_date?: Date | null;
  trial_ends_at?: Date | null;
  cancel_at_period_end?: boolean;
  cancelled_at?: Date | null;
  created_at?: Date;
  updated_at?: Date;
}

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
