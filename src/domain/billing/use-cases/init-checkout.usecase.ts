import { Injectable } from "@nestjs/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  PlanType,
  BillingInterval,
  SubscriptionStatus,
  InvoiceStatus,
} from "@/common";
import { Subscription } from "../entities/subscription.entity";
import {
  InitCheckoutInput,
  InitCheckoutData,
} from "../interface/billing.interface";

@Injectable()
export class InitCheckoutUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly invoiceRepo: InvoiceRepository,
    private readonly flutterwaveService: FlutterwaveService,
  ) {}

  async execute(
    input: InitCheckoutInput,
  ): Promise<IApiResponse<InitCheckoutData>> {
    try {
      const { userId, plan, interval, currency } = input;

      if (plan === PlanType.FREE) {
        return ResponseBuilder.error({
          message:
            "The free plan cannot be upgraded to. Choose Pro or Enterprise.",
          code: "INVALID_PLAN",
          statusCode: 400,
        });
      }

      const user = await this.userRepo.findByIdDomain(userId);
      if (!user) {
        return ResponseBuilder.notFound("User not found");
      }

      const def = this.flutterwaveService.resolvePlan(plan, interval);
      const { checkoutUrl, txRef } =
        await this.flutterwaveService.initiatePlanSubscription({
          userId,
          email: user.email,
          name: user.email,
          plan,
          interval,
        });

      // Start a trial subscription so the user is provisioned immediately;
      // the webhook flips it to ACTIVE once payment is confirmed.
      const existing = await this.subscriptionRepo.findByUserId(userId);
      const startedAt = new Date();
      const periodEnd = new Date(
        startedAt.getTime() +
          (interval === BillingInterval.YEARLY ? 365 : 30) *
            24 *
            60 *
            60 *
            1000,
      );
      const currencyCode = (currency ?? "NGN").toLowerCase();

      if (existing && existing.id) {
        await this.subscriptionRepo.updateFromPersistence(
          existing.id,
          Subscription.create({
            ...existing.snapshot(),
            plan,
            status: SubscriptionStatus.TRIALING,
            interval,
            amount: def.amount,
            currency: currencyCode,
            tx_ref: txRef,
            flw_plan_id: def.planId,
            current_period_start: startedAt,
            current_period_end: periodEnd,
            cancel_at_period_end: false,
            cancelled_at: null,
          }),
        );
      } else {
        await this.subscriptionRepo.create({
          user_id: userId,
          plan,
          status: SubscriptionStatus.TRIALING,
          interval,
          amount: def.amount,
          currency: currencyCode,
          tx_ref: txRef,
          flw_plan_id: def.planId,
          current_period_start: startedAt,
          current_period_end: periodEnd,
          cancel_at_period_end: false,
        });
      }

      await this.invoiceRepo.createForUser({
        user_id: userId,
        tx_ref: txRef,
        plan,
        amount: def.amount,
        currency: currencyCode,
        status: InvoiceStatus.PENDING,
      });

      return ResponseBuilder.success(
        { checkoutUrl, txRef },
        "Checkout initialized",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to initialize checkout");
    }
  }
}
