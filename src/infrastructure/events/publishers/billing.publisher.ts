import { Inject, Injectable } from "@nestjs/common";
import { IEventBus, EVENT_BUS } from "@/common";
import {
  PaymentFailedEvent,
  SubscriptionCancelledEvent,
  SubscriptionExpiredEvent,
  SubscriptionReceiptEvent,
  SubscriptionRenewalReminderEvent,
  TrialStartedEvent,
} from "../interface/event.interface";

@Injectable()
export class BillingEventPublisher {
  constructor(@Inject(EVENT_BUS) private readonly eventBus: IEventBus) {}

  async subscriptionReceipt(data: {
    userId: string;
    email: string;
    plan: string;
    amount: number;
    currency: string;
    txRef?: string;
    paidDate?: string;
    correlationId?: string;
  }) {
    await this.eventBus.publish(
      new SubscriptionReceiptEvent(
        data.userId,
        data.email,
        data.plan,
        data.amount,
        data.currency,
        data.txRef,
        data.paidDate,
        data.correlationId,
      ),
    );
  }

  async trialStarted(data: {
    userId: string;
    email: string;
    plan: string;
    trialEndDate?: string;
    correlationId?: string;
  }) {
    await this.eventBus.publish(
      new TrialStartedEvent(
        data.userId,
        data.email,
        data.plan,
        data.trialEndDate,
        data.correlationId,
      ),
    );
  }

  async subscriptionCancelled(data: {
    userId: string;
    email: string;
    plan?: string;
    correlationId?: string;
  }) {
    await this.eventBus.publish(
      new SubscriptionCancelledEvent(
        data.userId,
        data.email,
        data.plan,
        data.correlationId,
      ),
    );
  }

  async paymentFailed(data: {
    userId: string;
    email: string;
    plan?: string;
    amount?: number;
    currency?: string;
    correlationId?: string;
  }) {
    await this.eventBus.publish(
      new PaymentFailedEvent(
        data.userId,
        data.email,
        data.plan,
        data.amount,
        data.currency,
        data.correlationId,
      ),
    );
  }

  async subscriptionExpired(data: {
    userId: string;
    email: string;
    plan?: string;
    expiredDate?: string;
    correlationId?: string;
  }) {
    await this.eventBus.publish(
      new SubscriptionExpiredEvent(
        data.userId,
        data.email,
        data.plan,
        data.expiredDate,
        data.correlationId,
      ),
    );
  }

  async subscriptionRenewalReminder(data: {
    userId: string;
    email: string;
    plan?: string;
    renewalDate?: string;
    correlationId?: string;
  }) {
    await this.eventBus.publish(
      new SubscriptionRenewalReminderEvent(
        data.userId,
        data.email,
        data.plan,
        data.renewalDate,
        data.correlationId,
      ),
    );
  }
}
