import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { WebhookReceiptRepository } from "@/infrastructure/database/billing/webhook-receipt.repository";
import { FlutterwaveService } from "@/infrastructure/flutterwave/flutterwave.service";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  BillingInterval,
  InvoiceStatus,
  PlanType,
  SubscriptionStatus,
} from "@/common";
import { Subscription } from "@/domain/subscription/entities/subscription.entity";
import { Invoice } from "../entities/invoice.entity";
import { ReferralRepository } from "@/infrastructure/database/referral/referral.repository";
import { ReferralStatus } from "@/common";
import { FinalizeBadgePaymentUseCase } from "@/domain/user-badge/use-cases/finalize-badge-payment.usecase";
import { FailBadgePaymentUseCase } from "@/domain/user-badge/use-cases/fail-badge-payment.usecase";
import { BADGE_PREFIX } from "@/domain/user-badge/policies/badge.policy";
import {
  HandleWebhookInput,
  HandleWebhookResult,
  FlutterwaveWebhookPayload,
} from "../interface/billing.interface";

interface NormalizedEvent {
  eventType: string;
  txRef: string | null;
  transactionId: string | null;
  status: string;
  amount: number | null;
  currency: string | null;
  flwSubscriptionId: string | null;
  planToken: string | null;
}

/**
 * HandleWebhookUseCase
 * Processes Flutterwave webhooks idempotently:
 * - validates the `verify-hash` signature
 * - normalizes both flat (`tx_ref`) and nested (`data.tx_ref`) payloads
 * - skips already-processed tx_ref / transaction ids (webhook_receipts ledger)
 * - verifies successful charges server-to-server before activating
 * - validates amount/currency against the pending subscription
 * - handles subscription.created/updated/cancelled lifecycle events
 */
@Injectable()
export class HandleWebhookUseCase {
  private readonly logger = new StructuredLogger(HandleWebhookUseCase.name);

  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly invoiceRepo: InvoiceRepository,
    private readonly receiptRepo: WebhookReceiptRepository,
    private readonly flutterwaveService: FlutterwaveService,
    private readonly referralRepo: ReferralRepository,
    private readonly finalizeBadgePayment: FinalizeBadgePaymentUseCase,
    private readonly failBadgePayment: FailBadgePaymentUseCase,
  ) {}

  async execute(input: HandleWebhookInput): Promise<HandleWebhookResult> {
    const { payload, signature } = input;

    if (!this.flutterwaveService.validateWebhookSignature(payload, signature)) {
      return { accepted: false, reason: "Invalid signature" };
    }

    const event = this.normalize(payload);
    if (!event.txRef && !event.transactionId) {
      return { accepted: false, reason: "Missing transaction reference" };
    }

    // Idempotency: retried webhooks must not double-activate.
    if (event.txRef && (await this.receiptRepo.existsByTxRef(event.txRef))) {
      return { accepted: true, reason: "Duplicate webhook (tx_ref)" };
    }
    if (
      event.transactionId &&
      (await this.receiptRepo.existsByTransactionId(event.transactionId))
    ) {
      return { accepted: true, reason: "Duplicate webhook (transaction_id)" };
    }

    try {
      const eventName = event.eventType.toLowerCase();
      if (
        eventName.includes("subscription.cancelled") ||
        eventName.includes("subscription_cancelled")
      ) {
        await this.handleSubscriptionCancelled(event);
      } else if (
        eventName.includes("subscription.created") ||
        eventName.includes("subscription.updated") ||
        eventName === "subscription"
      ) {
        await this.handleSubscriptionUpsert(event);
      } else {
        await this.handleChargeEvent(event);
      }

      await this.recordReceipt(event, payload);
      return { accepted: true };
    } catch (error) {
      this.logger.error("Webhook processing failed", error);
      return { accepted: false, reason: "Processing failed" };
    }
  }

  private normalize(payload: FlutterwaveWebhookPayload): NormalizedEvent {
    const data = (payload.data ?? {}) as Record<string, unknown>;
    const str = (v: unknown): string | null =>
      typeof v === "string" && v.length > 0 ? v : null;
    const num = (v: unknown): number | null => {
      if (typeof v === "number" && Number.isFinite(v)) return v;
      if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v)))
        return Number(v);
      return null;
    };

    return {
      eventType: str(payload.event) ?? str(data.event) ?? "",
      txRef:
        str(payload.txRef) ??
        str(payload.tx_ref) ??
        str(data.tx_ref) ??
        str(data.txRef) ??
        null,
      transactionId:
        str(payload.id) ??
        str(data.id) ??
        str(payload.flwRef) ??
        str(data.flw_ref) ??
        str(data.flwRef) ??
        null,
      status: str(payload.status) ?? str(data.status) ?? "",
      amount: num(payload.amount) ?? num(data.amount),
      currency: str(payload.currency) ?? str(data.currency) ?? null,
      flwSubscriptionId:
        str(payload.subscription_id) ??
        str(data.subscription_id) ??
        str(data.subscriptionId) ??
        null,
      planToken: str(payload.plan) ?? str(data.plan) ?? null,
    };
  }

  private async handleChargeEvent(event: NormalizedEvent): Promise<void> {
    const eventStatus = event.status.toLowerCase();
    const txRef = event.txRef;

    if (eventStatus === "successful" || eventStatus === "success") {
      if (!txRef) return;
      const verification =
        await this.flutterwaveService.verifyTransaction(txRef);
      if (!verification || verification.verified !== true) {
        this.logger.error("Transaction not verified as paid", null, {
          txRef,
        });
        return;
      }

      // Badge checkouts are one-time payments; route them to the badge
      // finalizer instead of the subscription activator.
      if (txRef.startsWith(BADGE_PREFIX)) {
        await this.finalizeBadgePayment.execute({
          txRef,
          payment: verification,
        });
        return;
      }

      const sub = await this.subscriptionRepo.findByTxRef(txRef);
      const invoice = txRef ? await this.invoiceRepo.findByTxRef(txRef) : null;
      if (sub && sub.id) {
        // Amount/currency guard: never activate an underpaid charge.
        if (
          sub.amount != null &&
          verification.amount != null &&
          verification.amount < sub.amount
        ) {
          this.logger.error("Paid amount below expected", null, {
            txRef,
            expected: sub.amount,
            received: verification.amount,
          });
          await this.markInvoiceFailed(txRef);
          return;
        }
        if (
          verification.currency &&
          sub.currency &&
          verification.currency.toUpperCase() !== sub.currency.toUpperCase()
        ) {
          this.logger.error("Paid currency mismatch", null, {
            txRef,
            expected: sub.currency,
            received: verification.currency,
          });
          await this.markInvoiceFailed(txRef);
          return;
        }

        const invoicePlan = invoice?.snapshot().plan;
        const targetPlan =
          invoicePlan &&
          (Object.values(PlanType) as string[]).includes(invoicePlan)
            ? (invoicePlan as PlanType)
            : sub.plan;

        const now = new Date();
        const periodDays = sub.interval === BillingInterval.YEARLY ? 365 : 30;
        await this.subscriptionRepo.updateFromPersistence(
          sub.id,
          Subscription.create({
            ...sub.snapshot(),
            plan: targetPlan,
            status: SubscriptionStatus.ACTIVE,
            cancel_at_period_end: false,
            cancelled_at: null,
            trial_ends_at: null,
            current_period_start: now,
            current_period_end: new Date(
              now.getTime() + periodDays * 24 * 60 * 60 * 1000,
            ),
            flw_subscription_id:
              event.flwSubscriptionId ??
              sub.snapshot().flw_subscription_id ??
              (verification.transactionId != null
                ? String(verification.transactionId)
                : null),
          }),
        );
      }

      if (invoice && invoice.id) {
        await this.invoiceRepo.updateStatus(
          invoice.id,
          invoice.markPaid(String(verification.transactionId ?? "")),
        );
      }
      await this.applyReferralCommission(sub?.user_id, verification.amount);
      return;
    }

    if (eventStatus === "failed" || eventStatus === "cancelled") {
      if (txRef) {
        if (txRef.startsWith(BADGE_PREFIX)) {
          await this.failBadgePayment.execute(txRef);
          return;
        }
        await this.markInvoiceFailed(txRef);
        // A failed checkout must not leave a phantom TRIALING subscription
        // that grants paid entitlements.
        const sub = await this.subscriptionRepo.findByTxRef(txRef);
        if (
          sub &&
          sub.id &&
          (sub.status === SubscriptionStatus.TRIALING ||
            sub.status === SubscriptionStatus.PENDING)
        ) {
          await this.subscriptionRepo.updateFromPersistence(
            sub.id,
            Subscription.create({
              ...sub.snapshot(),
              status: SubscriptionStatus.CANCELED,
              cancelled_at: new Date(),
            }),
          );
        }
      }
    }
  }

  private async applyReferralCommission(
    referredUserId: string | undefined,
    paidAmount: number | undefined,
  ): Promise<void> {
    if (!referredUserId || !paidAmount || paidAmount <= 0) return;
    const referral =
      await this.referralRepo.findByReferredUserId(referredUserId);
    if (!referral || referral.status === ReferralStatus.COMPLETED) return;
    await this.referralRepo.updateById(referral.id, {
      status: ReferralStatus.COMPLETED,
      commission: Math.round(paidAmount * 0.1 * 100) / 100,
      notes: "10% first-payment revenue share",
    });
  }

  private async handleSubscriptionUpsert(
    event: NormalizedEvent,
  ): Promise<void> {
    if (!event.txRef && !event.flwSubscriptionId) return;
    const sub = event.txRef
      ? await this.subscriptionRepo.findByTxRef(event.txRef)
      : null;
    if (sub && sub.id) {
      await this.subscriptionRepo.updateFromPersistence(
        sub.id,
        Subscription.create({
          ...sub.snapshot(),
          status: SubscriptionStatus.ACTIVE,
          cancel_at_period_end: false,
          cancelled_at: null,
          trial_ends_at: null,
          flw_subscription_id:
            event.flwSubscriptionId ?? sub.snapshot().flw_subscription_id,
        }),
      );
    }
  }

  private async handleSubscriptionCancelled(
    event: NormalizedEvent,
  ): Promise<void> {
    const sub = event.txRef
      ? await this.subscriptionRepo.findByTxRef(event.txRef)
      : null;
    if (sub && sub.id) {
      await this.subscriptionRepo.updateFromPersistence(
        sub.id,
        Subscription.create({
          ...sub.snapshot(),
          status: SubscriptionStatus.CANCELED,
          cancelled_at: new Date(),
        }),
      );
    }
  }

  private async markInvoiceFailed(txRef: string): Promise<void> {
    const invoice = await this.invoiceRepo.findByTxRef(txRef);
    if (invoice && invoice.id && invoice.status !== InvoiceStatus.PAID) {
      await this.invoiceRepo.updateStatus(
        invoice.id,
        Invoice.create({
          ...invoice.snapshot(),
          status: InvoiceStatus.FAILED,
        }),
      );
    }
  }

  private async recordReceipt(
    event: NormalizedEvent,
    payload: FlutterwaveWebhookPayload,
  ): Promise<void> {
    try {
      await this.receiptRepo.create({
        transaction_id: event.transactionId,
        tx_ref: event.txRef,
        event_type: event.eventType || event.status || "unknown",
        payload: payload as Record<string, unknown>,
        status: "processed",
      });
    } catch (error) {
      // Unique-violation here just means a concurrent retry won the race.
      this.logger.error("Failed to record webhook receipt", error);
    }
  }
}
