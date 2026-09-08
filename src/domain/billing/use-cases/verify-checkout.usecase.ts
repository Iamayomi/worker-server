import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { SubscriptionStatus } from "@/common";
import { Subscription } from "../entities/subscription.entity";
import { SubscriptionData } from "../interface/billing.interface";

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
        return ResponseBuilder.error({
          message: "tx_ref is required",
          code: "INVALID_TX_REF",
          statusCode: 400,
        });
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
        return ResponseBuilder.error({
          message: "Transaction does not belong to this user",
          code: "FORBIDDEN",
          statusCode: 403,
        });
      }

      let subscription: SubscriptionData | null = null;
      if (sub && sub.id) {
        // Idempotent: re-verifying an already-active subscription is a no-op.
        if (sub.status !== SubscriptionStatus.ACTIVE) {
          const now = new Date();
          const periodEnd = sub.current_period_end ?? now;
          const updated = await this.subscriptionRepo.updateFromPersistence(
            sub.id,
            Subscription.create({
              ...sub.snapshot(),
              status: SubscriptionStatus.ACTIVE,
              cancel_at_period_end: false,
              cancelled_at: null,
              trial_ends_at: null,
              current_period_start: sub.current_period_start ?? now,
              current_period_end: periodEnd,
              flw_subscription_id:
                (sub.snapshot() as { flw_subscription_id?: string | null })
                  .flw_subscription_id ??
                (verification.transactionId != null
                  ? String(verification.transactionId)
                  : null),
            }),
          );
          subscription = updated.toJSON();
        } else {
          subscription = sub.toJSON();
        }
      }

      const invoice = await this.invoiceRepo.findByTxRef(txRef);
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
