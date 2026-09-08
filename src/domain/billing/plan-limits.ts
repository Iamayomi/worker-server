import { PlanType } from "@/common";
import { PlanLimits } from "./interface/billing.interface";

/**
 * TrialConfiguration
 * Length of the free Pro trial for new clients, in days.
 */
export const TRIAL_DURATION_DAYS = 14;

/**
 * Feature entitlement for each plan tier. Free tier is the baseline; Pro adds
 * Google Meet + Calendar; Enterprise adds Gmail. Prices are monthly NGN.
 */
export const PLAN_LIMITS: Record<PlanType, PlanLimits> = {
  [PlanType.FREE]: {
    maxActiveJobs: 2,
    maxRecruiterSeats: 1,
    allowsBoost: false,
    allowsJobAlertDistribution: false,
    allowsGoogleMeet: false,
    allowsGoogleCalendar: false,
    allowsGmailInbox: false,
    allowsTalentOutreach: false,
    maxMonthlyOutreach: 0,
    pricePerMonthNgn: 0,
  },
  [PlanType.PRO]: {
    maxActiveJobs: 10,
    maxRecruiterSeats: 5,
    allowsBoost: true,
    allowsJobAlertDistribution: true,
    allowsGoogleMeet: true,
    allowsGoogleCalendar: true,
    allowsGmailInbox: false,
    allowsTalentOutreach: true,
    maxMonthlyOutreach: 50,
    pricePerMonthNgn: 25000,
  },
  [PlanType.ENTERPRISE]: {
    maxActiveJobs: Number.POSITIVE_INFINITY,
    maxRecruiterSeats: Number.POSITIVE_INFINITY,
    allowsBoost: true,
    allowsJobAlertDistribution: true,
    allowsGoogleMeet: true,
    allowsGoogleCalendar: true,
    allowsGmailInbox: true,
    allowsTalentOutreach: true,
    maxMonthlyOutreach: Number.POSITIVE_INFINITY,
    pricePerMonthNgn: 75000,
  },
};

/**
 * Ranked plan order (higher = more entitlements), used for comparisons.
 */
export const PLAN_RANK: Record<PlanType, number> = {
  [PlanType.FREE]: 0,
  [PlanType.PRO]: 1,
  [PlanType.ENTERPRISE]: 2,
};

export function getPlanLimits(plan: PlanType): PlanLimits {
  return PLAN_LIMITS[plan] ?? PLAN_LIMITS[PlanType.FREE];
}

export function planMeetsOrExceeds(
  actual: PlanType,
  required: PlanType,
): boolean {
  return PLAN_RANK[actual] >= PLAN_RANK[required];
}
