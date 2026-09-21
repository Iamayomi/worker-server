import { Injectable, OnModuleInit } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EventName } from "@/common/enums/event.enum";
import { NotificationCategory } from "@/common";
import { EventBus } from "../event-bus";
import { EmailHandler } from "../handlers/email.handler";
import { NotificationHandler } from "../handlers/notification.handler";
import {
  PaymentFailedEvent,
  SubscriptionCancelledEvent,
  SubscriptionExpiredEvent,
  SubscriptionReceiptEvent,
  SubscriptionRenewalReminderEvent,
  TrialStartedEvent,
} from "../interface/event.interface";

@Injectable()
export class BillingSubscriber implements OnModuleInit {
  private readonly logger = new StructuredLogger(BillingSubscriber.name);

  constructor(
    private readonly eventBus: EventBus,
    private readonly emailHandler: EmailHandler,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  onModuleInit(): void {
    this.eventBus.on(
      EventName.BILLING_SUBSCRIPTION_RECEIPT,
      (event: SubscriptionReceiptEvent) =>
        this.handleSubscriptionReceipt(event),
    );
    this.eventBus.on(
      EventName.BILLING_TRIAL_STARTED,
      (event: TrialStartedEvent) => this.handleTrialStarted(event),
    );
    this.eventBus.on(
      EventName.BILLING_SUBSCRIPTION_CANCELLED,
      (event: SubscriptionCancelledEvent) =>
        this.handleSubscriptionCancelled(event),
    );
    this.eventBus.on(
      EventName.BILLING_PAYMENT_FAILED,
      (event: PaymentFailedEvent) => this.handlePaymentFailed(event),
    );
    this.eventBus.on(
      EventName.BILLING_SUBSCRIPTION_EXPIRED,
      (event: SubscriptionExpiredEvent) =>
        this.handleSubscriptionExpired(event),
    );
    this.eventBus.on(
      EventName.BILLING_SUBSCRIPTION_RENEWAL_REMINDER,
      (event: SubscriptionRenewalReminderEvent) =>
        this.handleSubscriptionRenewalReminder(event),
    );
  }

  private formatAmount(amount: number | undefined, currency?: string): string {
    if (amount == null) return "—";
    const symbol = currency === "NGN" ? "₦" : currency === "USD" ? "$" : "";
    return `${symbol}${Number(amount).toLocaleString()}`;
  }

  async handleSubscriptionReceipt(event: SubscriptionReceiptEvent) {
    this.logger.info("Handling billing.subscription.receipt", {
      user_id: event.userId,
      plan: event.plan,
    });

    const amount = this.formatAmount(event.amount, event.currency);

    if (event.email) {
      await this.emailHandler.sendSubscriptionReceiptEmail(event.email, {
        name: event.email.split("@")[0],
        plan: event.plan,
        amount,
        paidDate: event.paidDate,
        txRef: event.txRef,
      });
    }

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.BILLING,
      title: "Subscription activated",
      message: `Your ${event.plan} plan is now active. Payment of ${amount} received.`,
      metadata: {
        plan: event.plan,
        amount: event.amount,
        currency: event.currency,
        txRef: event.txRef,
      },
    });
  }

  async handleTrialStarted(event: TrialStartedEvent) {
    this.logger.info("Handling billing.trial.started", {
      user_id: event.userId,
      plan: event.plan,
    });

    if (event.email) {
      await this.emailHandler.sendTrialStartedEmail(event.email, {
        name: event.email.split("@")[0],
        plan: event.plan,
        trialEndDate: event.trialEndDate,
        upgradeUrl: undefined,
      });
    }

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.BILLING,
      title: "Free trial started",
      message: `Your ${event.plan} free trial is now active${
        event.trialEndDate ? ` until ${event.trialEndDate}` : ""
      }.`,
      metadata: { plan: event.plan, trialEndDate: event.trialEndDate },
    });
  }

  async handleSubscriptionCancelled(event: SubscriptionCancelledEvent) {
    this.logger.info("Handling billing.subscription.cancelled", {
      user_id: event.userId,
      plan: event.plan,
    });

    if (event.email) {
      await this.emailHandler.sendSubscriptionCancelledEmail(event.email, {
        name: event.email.split("@")[0],
        plan: event.plan,
        upgradeUrl: undefined,
      });
    }

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.BILLING,
      title: "Subscription cancelled",
      message: `Your ${
        event.plan || ""
      } subscription has been cancelled. You'll keep access until the end of your current period.`,
      metadata: { plan: event.plan },
    });
  }

  async handlePaymentFailed(event: PaymentFailedEvent) {
    this.logger.info("Handling billing.payment.failed", {
      user_id: event.userId,
      plan: event.plan,
    });

    const amount = this.formatAmount(event.amount, event.currency);

    if (event.email) {
      await this.emailHandler.sendPaymentFailedEmail(event.email, {
        name: event.email.split("@")[0],
        plan: event.plan,
        amount,
        retryUrl: undefined,
      });
    }

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.BILLING,
      title: "Payment failed",
      message: `We couldn't process your payment for the ${
        event.plan || ""
      } plan${amount !== "—" ? ` of ${amount}` : ""}. Your account is past due.`,
      metadata: {
        plan: event.plan,
        amount: event.amount,
        currency: event.currency,
      },
    });
  }

  async handleSubscriptionExpired(event: SubscriptionExpiredEvent) {
    this.logger.info("Handling billing.subscription.expired", {
      user_id: event.userId,
      plan: event.plan,
    });

    if (event.email) {
      await this.emailHandler.sendSubscriptionExpiredEmail(event.email, {
        name: event.email.split("@")[0],
        plan: event.plan,
        expiredDate: event.expiredDate,
        upgradeUrl: undefined,
      });
    }

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.BILLING,
      title: "Plan ended",
      message: `Your ${event.plan || ""} plan has ended. Your account is now on the Free plan.`,
      metadata: { plan: event.plan, expiredDate: event.expiredDate },
    });
  }

  async handleSubscriptionRenewalReminder(
    event: SubscriptionRenewalReminderEvent,
  ) {
    this.logger.info("Handling billing.subscription.renewal.reminder", {
      user_id: event.userId,
      plan: event.plan,
    });

    if (event.email) {
      await this.emailHandler.sendSubscriptionRenewalReminderEmail(
        event.email,
        {
          name: event.email.split("@")[0],
          plan: event.plan,
          renewalDate: event.renewalDate,
          manageUrl: undefined,
        },
      );
    }

    await this.notificationHandler.createInAppNotification({
      userId: event.userId,
      category: NotificationCategory.BILLING,
      title: "Subscription renews soon",
      message: `Your ${event.plan || ""} subscription renews${
        event.renewalDate ? ` on ${event.renewalDate}` : " soon"
      }.`,
      metadata: { plan: event.plan, renewalDate: event.renewalDate },
    });
  }
}
