import { PlanType } from "@/common";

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
  allowsOutlook: boolean;
  allowsMicrosoftTeams: boolean;
  allowsZoom: boolean;
  maxMonthlyOutreach: number;
  pricePerMonthNgn: number;
}

export interface QuotaUsage {
  current: number;
  max: number;
  unlimited: boolean;
}

export interface SubscriptionUsageData {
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
  currency: string;
  plans: PlanInfo[];
}
