import { PlanType, BillingInterval, SubscriptionStatus } from "@/common";
import {
  PLAN_LIMITS,
  TRIAL_DURATION_DAYS,
  getPlanLimits,
  planMeetsOrExceeds,
} from "@/domain/subscription/policies/subscription.policy";
import { getPlanPrice } from "@/domain/subscription/policies/subscription.policy";
import { Subscription } from "@/domain/subscription/entities/subscription.entity";

describe("billing plan catalogue (single source of truth)", () => {
  it("matches the documented NGN monthly pricing", () => {
    expect(PLAN_LIMITS[PlanType.FREE].pricePerMonthNgn).toBe(0);
    expect(PLAN_LIMITS[PlanType.STARTER].pricePerMonthNgn).toBe(7000);
    expect(PLAN_LIMITS[PlanType.PRO].pricePerMonthNgn).toBe(25000);
    expect(PLAN_LIMITS[PlanType.ENTERPRISE].pricePerMonthNgn).toBe(50000);
  });

  it("bills everything in NGN; Flutterwave converts at checkout", () => {
    expect(getPlanPrice(PlanType.STARTER, BillingInterval.MONTHLY)).toEqual({
      currency: "NGN",
      amount: 7000,
    });
    expect(getPlanPrice(PlanType.STARTER, BillingInterval.YEARLY)).toEqual({
      currency: "NGN",
      amount: 58800,
    });
    expect(getPlanPrice(PlanType.PRO, BillingInterval.MONTHLY)).toEqual({
      currency: "NGN",
      amount: 25000,
    });
    expect(getPlanPrice(PlanType.PRO, BillingInterval.YEARLY)).toEqual({
      currency: "NGN",
      amount: 210000,
    });
    expect(getPlanPrice(PlanType.ENTERPRISE, BillingInterval.MONTHLY)).toEqual({
      currency: "NGN",
      amount: 50000,
    });
    expect(getPlanPrice(PlanType.ENTERPRISE, BillingInterval.YEARLY)).toEqual({
      currency: "NGN",
      amount: 420000,
    });
  });

  it("gates Google integrations by tier", () => {
    expect(getPlanLimits(PlanType.FREE).allowsGoogleMeet).toBe(false);
    expect(getPlanLimits(PlanType.STARTER).allowsGoogleMeet).toBe(false);
    expect(getPlanLimits(PlanType.PRO).allowsGoogleMeet).toBe(true);
    expect(getPlanLimits(PlanType.PRO).allowsGmailInbox).toBe(false);
    expect(getPlanLimits(PlanType.ENTERPRISE).allowsGmailInbox).toBe(true);
  });

  it("ranks plans for entitlement checks", () => {
    expect(planMeetsOrExceeds(PlanType.PRO, PlanType.PRO)).toBe(true);
    expect(planMeetsOrExceeds(PlanType.FREE, PlanType.PRO)).toBe(false);
    expect(planMeetsOrExceeds(PlanType.PRO, PlanType.STARTER)).toBe(true);
    expect(planMeetsOrExceeds(PlanType.STARTER, PlanType.PRO)).toBe(false);
    expect(planMeetsOrExceeds(PlanType.ENTERPRISE, PlanType.PRO)).toBe(true);
  });

  it("grants a 14-day Pro trial", () => {
    expect(TRIAL_DURATION_DAYS).toBe(14);
  });
});

describe("subscription state transitions", () => {
  const base = {
    user_id: "user-1",
    plan: PlanType.PRO,
    status: SubscriptionStatus.TRIALING,
    interval: BillingInterval.MONTHLY,
    amount: 25000,
    currency: "NGN",
    cancel_at_period_end: false,
  };

  it("cancel at period end keeps status but flags cancellation", () => {
    const sub = Subscription.create({ ...base });
    const cancelled = sub.markCancelled(true);
    expect(cancelled.cancel_at_period_end).toBe(true);
    expect(cancelled.status).toBe(SubscriptionStatus.TRIALING);
  });

  it("isActive covers trialing and active only", () => {
    expect(Subscription.create({ ...base }).isActive()).toBe(true);
    expect(
      Subscription.create({
        ...base,
        status: SubscriptionStatus.ACTIVE,
      }).isActive(),
    ).toBe(true);
    expect(
      Subscription.create({
        ...base,
        status: SubscriptionStatus.CANCELED,
      }).isActive(),
    ).toBe(false);
  });
});
