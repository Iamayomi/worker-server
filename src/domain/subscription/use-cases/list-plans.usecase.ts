import { Injectable } from "@nestjs/common";
import { BillingInterval, PlanType } from "@/common";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { getPlanLimits } from "../policies/subscription.policy";
import { getPlanPrice } from "../policies/subscription.policy";
import { ListPlansData } from "../interface/plan.interface";

/**
 * ListPlansUseCase
 * Returns the canonical plan catalogue (limits + prices) so the frontend never
 * hardcodes prices. Single source of truth lives in
 * `policies/subscription.policy.ts` (entitlements + NGN prices). Flutterwave
 * converts NGN to the customer's card currency at checkout, so billing is
 * NGN-only.
 */
@Injectable()
export class ListPlansUseCase {
  execute(): IApiResponse<ListPlansData> {
    const currency = getPlanPrice(
      PlanType.FREE,
      BillingInterval.MONTHLY,
    ).currency;

    const plans = [
      PlanType.FREE,
      PlanType.STARTER,
      PlanType.PRO,
      PlanType.ENTERPRISE,
    ].map(plan => {
      const monthly = getPlanPrice(plan, BillingInterval.MONTHLY);
      const yearly = getPlanPrice(plan, BillingInterval.YEARLY);
      return {
        plan,
        limits: getPlanLimits(plan),
        monthly: { amount: monthly.amount, currency: monthly.currency },
        yearly: { amount: yearly.amount, currency: yearly.currency },
      };
    });

    return ResponseBuilder.success({ currency, plans }, "Plans retrieved");
  }
}
