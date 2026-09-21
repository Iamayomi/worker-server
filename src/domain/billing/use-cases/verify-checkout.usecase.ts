import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import {
  ResponseBuilder,
  createBadRequestError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  SubscriptionStatus,
  BillingInterval,
  InvoiceStatus,
  PlanType,
} from "@/common";
import { Subscription } from "@/domain/subscription/entities/subscription.entity";
import { SubscriptionData } from "@/domain/subscription/interface/subscription.interface";

/**
 * VerifyCheckoutUseCase
 * User-initiated confirmation for the Flutterwave redirect flow
 * (`/billing?checkout=success&tx_ref=...`). Verifies server-to-server and
 * activates the subscription idempotently so the UI never depends solely on
 * the async webhook.
 */
@Injectable()
export class VerifyCheckoutUseCase {
  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly invoiceRepo: InvoiceRepository,
    private readonly flutterwaveService: FlutterwaveService,
  ) {}

  async execute(
    userId: string,
    txRef: string,
  ): Promise<
    IApiResponse<{ verified: boolean; subscription: SubscriptionData | null }>
  > {
    try {
      if (!txRef) {
        return ResponseBuilder.error(
          createBadRequestError("tx_ref is required"),
        );
      }

      const verification =
        await this.flutterwaveService.verifyTransaction(txRef);
      if (!verification || verification.verified !== true) {
        return ResponseBuilder.success(
          { verified: false, subscription: null },
          "Payment not yet confirmed",
        );
      }

      const sub = await this.subscriptionRepo.findByTxRef(txRef);
      // Guard against cross-user confirmation attempts.
      if (sub && sub.user_id !== userId) {
        return ResponseBuilder.error(
          createForbiddenError("Transaction does not belong to this user"),
        );
      }

      const invoice = await this.invoiceRepo.findByTxRef(txRef);

      // Idempotent: an already-paid invoice means this checkout was applied.
      if (invoice?.status === InvoiceStatus.PAID) {
        return ResponseBuilder.success(
          { verified: true, subscription: sub ? sub.toJSON() : null },
          "Payment already verified",
        );
      }

      // The purchased plan is recorded on the invoice; the subscription row
      // only holds the *entitled* plan until payment confirms the switch.
      const invoicePlan = invoice?.snapshot().plan;
      const targetPlan =
        invoicePlan &&
        (Object.values(PlanType) as string[]).includes(invoicePlan)
          ? (invoicePlan as PlanType)
          : sub?.plan;

      let subscription: SubscriptionData | null = null;
      if (sub && sub.id && targetPlan) {
        const snapshot = sub.snapshot();
        const now = new Date();
        const days = snapshot.interval === BillingInterval.YEARLY ? 365 : 30;
        const updated = await this.subscriptionRepo.updateFromPersistence(
          sub.id,
          Subscription.create({
            ...snapshot,
            plan: targetPlan,
            status: SubscriptionStatus.ACTIVE,
            cancel_at_period_end: false,
            cancelled_at: null,
            trial_ends_at: null,
            current_period_start: now,
            current_period_end: new Date(
              now.getTime() + days * 24 * 60 * 60 * 1000,
            ),
            flw_subscription_id:
              snapshot.flw_subscription_id ??
              (verification.transactionId != null
                ? String(verification.transactionId)
                : null),
          }),
        );
        subscription = updated.toJSON();
      }

      if (invoice && invoice.id) {
        await this.invoiceRepo.updateStatus(
          invoice.id,
          invoice.markPaid(String(verification.transactionId ?? "")),
        );
      }

      return ResponseBuilder.success(
        { verified: true, subscription },
        "Payment verified",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to verify checkout");
    }
  }
}
