import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { SubscriptionInvoiceRepository } from "@/infrastructure/database/billing/subscription-invoice.repository";
import { WebhookReceiptRepository } from "@/infrastructure/database/billing/webhook-receipt.repository";
import { Subscription as DomainSubscription } from "../entities/subscription.entity";
import { SubscriptionInvoice as DomainInvoice } from "../entities/subscription-invoice.entity";
import { BillingEventPublisher } from "@/infrastructure/events/publishers/billing.publisher";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { PlanType, SubscriptionStatus } from "@/common";

/**
 * FlutterwaveWebhookPayload
 * Loose typing of the Flutterwave webhook body.
 */
export interface FlutterwaveWebhookPayload {
  event?: string;
  data?: {
    id?: number;
    tx_ref?: string;
    flw_ref?: string;
    amount?: number;
    currency?: string;
    status?: string;
    payment_plan?: number;
    customer?: { email?: string; name?: string };
    meta?: { user_id?: string; plan?: string };
    created_at?: string;
  };
}

/**
 * HandleSubscriptionWebhookUseCase
 * Reconciles Flutterwave webhook events against our subscription state.
 * Idempotent: duplicate deliveries are ignored via the webhook receipts ledger.
 */
@Injectable()
export class HandleSubscriptionWebhookUseCase {
  private readonly logger = new StructuredLogger(
    HandleSubscriptionWebhookUseCase.name,
  );

  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly invoiceRepo: SubscriptionInvoiceRepository,
    private readonly receiptRepo: WebhookReceiptRepository,
    private readonly configService: ConfigService,
    private readonly billingPublisher: BillingEventPublisher,
    private readonly userRepo: UserRepository,
  ) {}

  async execute(
    payload: FlutterwaveWebhookPayload,
  ): Promise<{ handled: boolean; event: string; skipped: boolean }> {
    const event = payload.event || "unknown";
    const data = payload.data || {};

    const txRef = data.tx_ref;
    const transactionId = data.id ? String(data.id) : undefined;

    try {
      if (txRef) {
        const existing = await this.receiptRepo.existsByTxRef(txRef);
        if (existing) {
          this.logger.info("Duplicate webhook skipped", { event, txRef });
          return { handled: true, event, skipped: true };
        }
      } else if (transactionId) {
        const existing =
          await this.receiptRepo.existsByTransactionId(transactionId);
        if (existing) {
          this.logger.info("Duplicate webhook skipped", {
            event,
            transactionId,
          });
          return { handled: true, event, skipped: true };
        }
      }

      switch (event) {
        case "charge.success":
          await this.handleChargeSuccess(data);
          break;
        case "charge.failed":
        case "charge.failed.retry":
          await this.handleChargeFailed(data);
          break;
        case "subscription.cancelled":
          await this.handleSubscriptionCancelled(data);
          break;
        default:
          this.logger.info("Unhandled webhook event", { event });
          return { handled: false, event, skipped: false };
      }

      if (txRef || transactionId) {
        await this.receiptRepo.create({
          tx_ref: txRef ?? null,
          transaction_id: transactionId ?? null,
          event_type: event,
          payload: payload as Record<string, any>,
          status: "processed",
        });
      }

      return { handled: true, event, skipped: false };
    } catch (error) {
      this.logger.error("Webhook handling failed", error, { event, txRef });
      throw error;
    }
  }

  private planIdToType(planId?: number): PlanType {
    if (!planId) return PlanType.PRO;
    const planIds = this.configService.get<{ pro: number; enterprise: number }>(
      "flutterwave.plan_ids",
      { infer: true },
    ) as { pro: number; enterprise: number };
    if (planIds.enterprise && planId === planIds.enterprise) {
      return PlanType.ENTERPRISE;
    }
    return PlanType.PRO;
  }

  private async handleChargeSuccess(data: any): Promise<void> {
    const user_id = data.meta?.user_id;
    let subscription: DomainSubscription | null = null;

    if (user_id) {
      subscription = await this.subscriptionRepo.findByUserId(user_id);
    } else {
      subscription = await this.findSubscriptionByTxRef(data.tx_ref);
    }

    if (!subscription) {
      this.logger.warn("No subscription found for charge.success", {
        txRef: data.tx_ref,
      });
      return;
    }

    const plan = data.meta?.plan
      ? (data.meta.plan as PlanType)
      : this.planIdToType(data.payment_plan);

    const updated = subscription
      .update({
        plan,
        status: SubscriptionStatus.ACTIVE,
        amount: data.amount ?? subscription.amount,
        currency: data.currency ?? subscription.currency,
        cancelled_at: null,
        trial_ends_at: null,
      })
      .snapshot();

    // Single-statement update; the hydrated subscription is already in hand so
    // the base repo's find -> update -> find round trips are unnecessary.
    await this.subscriptionRepo.updateByUserId(subscription.userId, {
      plan: updated.plan,
      status: updated.status,
      amount: updated.amount ?? null,
      currency: updated.currency ?? "NGN",
      cancelled_at: updated.cancelled_at ?? null,
      trial_ends_at: updated.trial_ends_at ?? null,
    });

    await this.recordInvoice({
      user_id: subscription.userId,
      tx_ref: data.tx_ref,
      transaction_id: data.id ? String(data.id) : undefined,
      plan,
      amount: data.amount,
      currency: data.currency,
      status: "success",
      paid_at: data.created_at ? new Date(data.created_at) : new Date(),
    });

    await this.billingPublisher.subscriptionReceipt({
      userId: subscription.userId,
      email: data.customer?.email || "",
      plan,
      amount: data.amount ?? 0,
      currency: data.currency ?? "NGN",
      txRef: data.tx_ref,
      paidDate: data.created_at
        ? new Date(data.created_at).toISOString()
        : new Date().toISOString(),
    });

    this.logger.info("Subscription activated", {
      userId: subscription.userId,
      plan,
    });
  }

  private async handleChargeFailed(data: any): Promise<void> {
    const user_id = data.meta?.user_id;
    if (!user_id) return;

    const subscription = await this.subscriptionRepo.findByUserId(user_id);
    if (!subscription) return;

    await this.subscriptionRepo.updateByUserId(user_id, {
      status: SubscriptionStatus.PAST_DUE,
    });

    this.logger.info("Subscription marked past due", { userId: user_id });

    await this.billingPublisher.paymentFailed({
      userId: user_id,
      email: await this.resolveUserEmail(user_id),
      plan: subscription.plan,
      amount: data.amount ?? subscription.amount ?? undefined,
      currency: data.currency ?? subscription.currency,
    });
  }

  private async handleSubscriptionCancelled(data: any): Promise<void> {
    const user_id = data.meta?.user_id;
    let subscription: DomainSubscription | null = null;

    if (user_id) {
      subscription = await this.subscriptionRepo.findByUserId(user_id);
    } else {
      subscription = await this.findSubscriptionByTxRef(data.tx_ref);
    }

    if (!subscription) return;

    const plan = subscription.plan;

    await this.subscriptionRepo.updateByUserId(subscription.userId, {
      status: SubscriptionStatus.CANCELED,
      cancel_at_period_end: false,
      cancelled_at: new Date(),
    });

    this.logger.info("Subscription cancelled", {
      userId: subscription.userId,
    });

    await this.billingPublisher.subscriptionCancelled({
      userId: subscription.userId,
      email: await this.resolveUserEmail(subscription.userId),
      plan,
    });
  }

  private async resolveUserEmail(userId: string): Promise<string> {
    const user = await this.userRepo.findByIdDomain(userId);
    return user?.email || "";
  }

  private async findSubscriptionByTxRef(
    txRef?: string,
  ): Promise<DomainSubscription | null> {
    if (!txRef) return null;
    const invoice = await this.invoiceRepo.findByTxRef(txRef);
    if (!invoice) return null;
    return this.subscriptionRepo.findByUserId(invoice.userId);
  }

  private async recordInvoice(data: {
    user_id: string;
    tx_ref?: string;
    transaction_id?: string;
    plan: PlanType;
    amount?: number;
    currency?: string;
    status: string;
    paid_at: Date;
  }): Promise<void> {
    if (data.tx_ref) {
      const existing = await this.invoiceRepo.existsByTxRef(data.tx_ref);
      if (existing) return;
    }

    const invoice = DomainInvoice.create({
      user_id: data.user_id,
      tx_ref: data.tx_ref ?? null,
      transaction_id: data.transaction_id ?? null,
      plan: data.plan,
      amount: data.amount ?? null,
      currency: data.currency ?? "NGN",
      status: data.status,
      paid_at: data.paid_at,
    });

    await this.invoiceRepo.create(this.invoiceRepo.toPersistence(invoice));
  }
}
