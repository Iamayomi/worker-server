import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { randomUUID } from "crypto";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import {
  ResponseBuilder,
  createBadRequestError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { PlanType, Currency } from "@/common";
import { PLAN_LIMITS } from "../plan-policy";

const SUPPORTED_CHECKOUT_CURRENCIES: Currency[] = [Currency.NGN, Currency.USD];

export interface InitCheckoutData {
  userId: string;
  plan: PlanType;
  currency?: Currency;
}

export interface InitCheckoutResult {
  checkoutUrl: string;
  txRef: string;
}

/**
 * InitCheckoutUseCase
 * Returns a hosted Flutterwave payment link for the requested plan.
 */
@Injectable()
export class InitCheckoutUseCase {
  private readonly logger = new StructuredLogger(InitCheckoutUseCase.name);

  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly userRepo: UserRepository,
    private readonly flutterwave: FlutterwaveService,
    private readonly configService: ConfigService,
  ) {}

  async execute(
    data: InitCheckoutData,
  ): Promise<IApiResponse<InitCheckoutResult>> {
    try {
      if (data.plan === PlanType.FREE) {
        return ResponseBuilder.error(
          createBadRequestError("Free plan does not require checkout"),
        );
      }

      const planIds = this.configService.get<{
        pro: number;
        enterprise: number;
      }>("flutterwave.plan_ids", { infer: true }) as {
        pro: number;
        enterprise: number;
      };

      const planId =
        data.plan === PlanType.ENTERPRISE ? planIds.enterprise : planIds.pro;

      if (!planId) {
        return ResponseBuilder.error(
          createBadRequestError("Selected plan is not configured for checkout"),
        );
      }

      const user = await this.userRepo.findByIdDomain(data.userId);
      if (!user) {
        return ResponseBuilder.error(createNotFoundError("User", "id"));
      }

      const currency =
        data.currency ||
        (this.configService.get<string>("flutterwave.currency", {
          infer: true,
        }) as Currency);

      if (!SUPPORTED_CHECKOUT_CURRENCIES.includes(currency)) {
        return ResponseBuilder.error(
          createBadRequestError(
            `Currency ${currency} is not supported for checkout`,
          ),
        );
      }

      const baseAmount = PLAN_LIMITS[data.plan].pricePerMonthNgn;
      const converted =
        currency === Currency.NGN
          ? { amount: baseAmount, rate: 1 }
          : await this.convertTo(currency, baseAmount);
      const amount = converted.amount;
      const frontendUrl = this.configService.get<string>("app.frontend_url", {
        infer: true,
      });

      const txRef = `wrk_${data.userId.slice(0, 8)}_${randomUUID().slice(0, 8)}`;
      const result = await this.flutterwave.initiatePayment({
        tx_ref: txRef,
        amount,
        currency,
        payment_plan: planId,
        redirect_url: `${frontendUrl}/dashboard/billing?tx_ref=${txRef}`,
        customer: { email: user.email, name: user.email },
        meta: {
          user_id: data.userId,
          plan: data.plan,
          currency,
          rate: converted.rate,
          base_amount: baseAmount,
        },
      });

      this.logger.info("Checkout initialized", {
        userId: data.userId,
        plan: data.plan,
        currency,
        txRef,
      });

      return ResponseBuilder.success({
        checkoutUrl: result.link,
        txRef: result.tx_ref,
      });
    } catch (error) {
      this.logger.error("Init checkout failed", error);
      return ResponseBuilder.internalError("Failed to initialize checkout");
    }
  }

  /**
   * Converts a base NGN amount into a target currency using the live
   * Flutterwave rate. Falls back to the base NGN amount when the rate is
   * unavailable so checkout still succeeds, logging the failure.
   */
  private async convertTo(
    target: Currency,
    baseAmount: number,
  ): Promise<{ amount: number; rate: number }> {
    try {
      const rate = await this.flutterwave.getConversionRateTo(target);
      const amount = Math.round(baseAmount * rate * 100) / 100;
      return { amount, rate };
    } catch (error) {
      this.logger.error(
        `Live conversion to ${target} failed; falling back to NGN base`,
        error,
      );
      return { amount: baseAmount, rate: 1 };
    }
  }
}
