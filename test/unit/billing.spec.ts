import { PlanType, BillingInterval, SubscriptionStatus } from "@/common";
import {
  PLAN_LIMITS,
  TRIAL_DURATION_DAYS,
  getPlanLimits,
  planMeetsOrExceeds,
} from "@/domain/billing/plan-limits";
import { Subscription } from "@/domain/billing/entities/subscription.entity";

describe("billing plan catalogue (single source of truth)", () => {
  it("matches the documented Flutterwave pricing", () => {
    expect(PLAN_LIMITS[PlanType.FREE].pricePerMonthNgn).toBe(0);
    expect(PLAN_LIMITS[PlanType.PRO].pricePerMonthNgn).toBe(25000);
    expect(PLAN_LIMITS[PlanType.ENTERPRISE].pricePerMonthNgn).toBe(75000);
  });

  it("gates Google integrations by tier", () => {
    expect(getPlanLimits(PlanType.FREE).allowsGoogleMeet).toBe(false);
    expect(getPlanLimits(PlanType.PRO).allowsGoogleMeet).toBe(true);
    expect(getPlanLimits(PlanType.PRO).allowsGmailInbox).toBe(false);
    expect(getPlanLimits(PlanType.ENTERPRISE).allowsGmailInbox).toBe(true);
  });

  it("ranks plans for entitlement checks", () => {
    expect(planMeetsOrExceeds(PlanType.PRO, PlanType.PRO)).toBe(true);
    expect(planMeetsOrExceeds(PlanType.FREE, PlanType.PRO)).toBe(false);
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
