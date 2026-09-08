import { PlanType, SubscriptionStatus, BillingInterval } from "@/common";

/**
 * Feature limits available to a given plan. This is the contract both the
 * frontend and plan-guards depend on.
 */
export interface PlanLimits {
  maxActiveJobs: number;
  maxRecruiterSeats: number;
  allowsBoost: boolean;
  allowsJobAlertDistribution: boolean;
  allowsGoogleMeet: boolean;
  allowsGoogleCalendar: boolean;
  allowsGmailInbox: boolean;
  allowsTalentOutreach: boolean;
  maxMonthlyOutreach: number;
  pricePerMonthNgn: number;
}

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
 * Aggregated billing status returned by GET /billing.
 */
export interface SubscriptionResponse {
  subscription: SubscriptionData | null;
  effectivePlan: PlanType;
  limits: PlanLimits;
}

/**
 * Result of initializing a Flutterwave payment plan subscription.
 */
export interface InitCheckoutData {
  checkoutUrl: string;
  txRef: string;
}

/**
 * A single subscription invoice.
 */
export interface SubscriptionInvoiceData {
  id: string;
  txRef: string | null;
  transactionId: string | null;
  plan: string;
  amount: number | null;
  currency: string;
  status: string;
  paidAt: Date | null;
  createdAt?: Date;
}

export interface ListInvoicesResponse {
  invoices: SubscriptionInvoiceData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Raw Flutterwave webhook event forwarded to the billing use case.
 */
export interface FlutterwaveWebhookPayload {
  id?: number;
  txRef?: string;
  tx_ref?: string;
  flwRef?: string;
  amount?: number;
  currency?: string;
  status?: string;
  plan?: string;
  customer?: { email?: string; id?: number };
  [key: string]: unknown;
}

export interface HandleWebhookInput {
  payload: FlutterwaveWebhookPayload;
  signature: string;
}

export interface HandleWebhookResult {
  accepted: boolean;
  reason?: string;
}

export interface InitCheckoutInput {
  userId: string;
  plan: PlanType;
  interval: BillingInterval;
  currency?: string;
}

export interface PlanDefinition {
  plan: PlanType;
  interval: BillingInterval;
  planId: string | undefined;
  amount: number;
  description: string;
}

export interface QuotaUsage {
  current: number;
  max: number;
  unlimited: boolean;
}

export interface BillingUsageData {
  effectivePlan: PlanType;
  jobPostings: QuotaUsage;
  recruiterSeats: QuotaUsage;
}

export interface PlanPrice {
  amount: number;
  currency: string;
}

export interface PlanInfo {
  plan: PlanType;
  limits: PlanLimits;
  monthly: PlanPrice;
  yearly: PlanPrice;
}

export interface ListPlansData {
  plans: PlanInfo[];
}
