import { Injectable } from "@nestjs/common";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import { ResponseBuilder, createBadRequestError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  PlanType,
  BillingInterval,
  SubscriptionStatus,
  InvoiceStatus,
} from "@/common";
import { Subscription } from "@/domain/subscription/entities/subscription.entity";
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
      const { userId, plan, interval } = input;

      if (plan === PlanType.FREE) {
        return ResponseBuilder.error(
          createBadRequestError(
            "The free plan cannot be upgraded to. Choose Starter, Pro or Enterprise.",
          ),
        );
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

      // Stage the pending purchase WITHOUT granting the plan: the plan only
      // changes once payment is confirmed (verify-checkout / webhook). If the
      // user already has an entitled plan, keep it untouched so an abandoned
      // or downgrade checkout never changes what they can access.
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
      const currencyCode = def.currency.toLowerCase();
      const isAlreadyEntitled =
        existing?.status === SubscriptionStatus.ACTIVE ||
        existing?.status === SubscriptionStatus.TRIALING;

      if (existing && existing.id) {
        const snapshot = existing.snapshot();
        await this.subscriptionRepo.updateFromPersistence(
          existing.id,
          Subscription.create({
            ...snapshot,
            plan: isAlreadyEntitled ? snapshot.plan : plan,
            status: isAlreadyEntitled
              ? snapshot.status
              : SubscriptionStatus.PENDING,
            interval,
            amount: def.amount,
            currency: currencyCode,
            tx_ref: txRef,
            flw_plan_id: def.planId,
            current_period_start: isAlreadyEntitled
              ? (snapshot.current_period_start ?? startedAt)
              : null,
            current_period_end: isAlreadyEntitled
              ? (snapshot.current_period_end ?? periodEnd)
              : null,
            cancel_at_period_end: isAlreadyEntitled
              ? snapshot.cancel_at_period_end
              : false,
            cancelled_at: isAlreadyEntitled
              ? (snapshot.cancelled_at ?? null)
              : null,
          }),
        );
      } else {
        await this.subscriptionRepo.create({
          user_id: userId,
          plan,
          status: SubscriptionStatus.PENDING,
          interval,
          amount: def.amount,
          currency: currencyCode,
          tx_ref: txRef,
          flw_plan_id: def.planId,
          current_period_start: null,
          current_period_end: null,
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
