import { PlanType, BillingInterval } from "@/common";
import { PlanLimits } from "../interface/plan.interface";

/**
 * TrialConfiguration
 * Length of the free Pro trial for new clients, in days.
 */
export const TRIAL_DURATION_DAYS = 14;

/**
 * Feature entitlement for each plan tier. Free tier is the baseline; Starter
 * is the price-sensitive on-ramp; Pro adds Google Meet + Calendar + outreach;
 * Enterprise adds Gmail. Billing is NGN-only — the single source of truth for
 * amounts is `PLAN_PRICES_NGN`. `pricePerMonthNgn` is kept for convenience.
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
    allowsOutlook: false,
    allowsMicrosoftTeams: false,
    allowsZoom: false,
    maxMonthlyOutreach: 0,
    pricePerMonthNgn: 0,
  },
  [PlanType.STARTER]: {
    maxActiveJobs: 4,
    maxRecruiterSeats: 2,
    allowsBoost: false,
    allowsJobAlertDistribution: false,
    allowsGoogleMeet: false,
    allowsGoogleCalendar: false,
    allowsGmailInbox: false,
    allowsOutlook: false,
    allowsMicrosoftTeams: false,
    allowsZoom: false,
    maxMonthlyOutreach: 0,
    pricePerMonthNgn: 7000,
  },
  [PlanType.PRO]: {
    maxActiveJobs: 10,
    maxRecruiterSeats: 5,
    allowsBoost: true,
    allowsJobAlertDistribution: true,
    allowsGoogleMeet: true,
    allowsGoogleCalendar: true,
    allowsGmailInbox: false,
    allowsOutlook: true,
    allowsMicrosoftTeams: true,
    allowsZoom: true,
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
    allowsOutlook: true,
    allowsMicrosoftTeams: true,
    allowsZoom: true,
    maxMonthlyOutreach: Number.POSITIVE_INFINITY,
    pricePerMonthNgn: 50000,
  },
};

/**
 * Ranked plan order (higher = more entitlements), used for comparisons.
 */
export const PLAN_RANK: Record<PlanType, number> = {
  [PlanType.FREE]: 0,
  [PlanType.STARTER]: 1,
  [PlanType.PRO]: 2,
  [PlanType.ENTERPRISE]: 3,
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

/**
 * Canonical NGN price book (single source of truth for what customers pay).
 * Flutterwave plans are created in NGN only; Flutterwave converts the charge
 * to the card's currency at checkout, so no USD price book or rate is needed.
 * Yearly is 70% of 12× monthly (30% off).
 */
export const PLAN_PRICES_NGN: Record<
  PlanType,
  { monthly: number; yearly: number }
> = {
  [PlanType.FREE]: { monthly: 0, yearly: 0 },
  [PlanType.STARTER]: { monthly: 7000, yearly: 58800 },
  [PlanType.PRO]: { monthly: 25000, yearly: 210000 },
  [PlanType.ENTERPRISE]: { monthly: 50000, yearly: 420000 },
};

export function getPlanPrice(
  plan: PlanType,
  interval: BillingInterval,
): { currency: "NGN"; amount: number } {
  const ngn = PLAN_PRICES_NGN[plan] ?? PLAN_PRICES_NGN[PlanType.FREE];
  const amount = interval === BillingInterval.YEARLY ? ngn.yearly : ngn.monthly;
  return { currency: "NGN", amount };
}
