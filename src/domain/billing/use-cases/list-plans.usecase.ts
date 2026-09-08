import { Injectable } from "@nestjs/common";
import { BillingInterval, PlanType } from "@/common";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { getPlanLimits } from "../plan-limits";
import { ListPlansData } from "../interface/billing.interface";

/**
 * ListPlansUseCase
 * Returns the canonical plan catalogue (limits + Flutterwave amounts) so the
 * frontend never hardcodes prices. Single source of truth lives in
 * `plan-limits.ts` + `FlutterwaveService.resolvePlan()`.
 */
@Injectable()
export class ListPlansUseCase {
  constructor(private readonly flutterwaveService: FlutterwaveService) {}

  async execute(): Promise<IApiResponse<ListPlansData>> {
    try {
      const plans = [PlanType.FREE, PlanType.PRO, PlanType.ENTERPRISE].map(
        plan => {
          if (plan === PlanType.FREE) {
            return {
              plan,
              limits: getPlanLimits(plan),
              monthly: { amount: 0, currency: "NGN" },
              yearly: { amount: 0, currency: "NGN" },
            };
          }
          const monthly = this.flutterwaveService.resolvePlan(
            plan,
            BillingInterval.MONTHLY,
          );
          const yearly = this.flutterwaveService.resolvePlan(
            plan,
            BillingInterval.YEARLY,
          );
          return {
            plan,
            limits: getPlanLimits(plan),
            monthly: { amount: monthly.amount, currency: "NGN" },
            yearly: { amount: yearly.amount, currency: "NGN" },
          };
        },
      );
      return ResponseBuilder.success({ plans }, "Plans retrieved");
    } catch {
      return ResponseBuilder.internalError("Failed to retrieve plans");
    }
  }
}
