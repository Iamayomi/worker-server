import { PlanType, SubscriptionStatus, BillingInterval } from "@/common";

export interface AdminSubscriptionListItemData {
  id: string;
  userId: string;
  userEmail: string | null;
  accountType: string | null;
  plan: string;
  status: string;
  interval: string;
  amount: number | null;
  currency: string;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: Date | null;
  trialEndsAt: Date | null;
  cancelledAt: Date | null;
  createdAt: Date;
}

export interface AdminListSubscriptionsData {
  subscriptions: AdminSubscriptionListItemData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminChangePlanData {
  id: string;
  plan: PlanType;
  interval: string;
  amount: number;
  currency: string;
}

export interface AdminSubscriptionMutationData {
  id: string;
  userId: string;
  userEmail: string | null;
  plan: PlanType;
  status: SubscriptionStatus;
  interval: BillingInterval;
  amount: number | null;
  currency: string;
}
