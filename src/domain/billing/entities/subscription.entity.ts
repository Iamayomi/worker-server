import { PlanType, SubscriptionStatus } from "@/common";
import {
  SubscriptionProps,
  SubscriptionData,
} from "../interface/subscription.interface";

export class Subscription {
  private constructor(private readonly props: SubscriptionProps) {}

  static create(
    props: Omit<SubscriptionProps, "id" | "created_at" | "updated_at">,
  ): Subscription {
    const now = new Date();
    return new Subscription({
      ...props,
      plan: props.plan || PlanType.FREE,
      status: props.status || SubscriptionStatus.TRIALING,
      currency: props.currency || "NGN",
      cancel_at_period_end: props.cancel_at_period_end ?? false,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: SubscriptionProps): Subscription {
    return new Subscription({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get userId(): string {
    return this.props.user_id;
  }

  get plan(): PlanType {
    return this.props.plan;
  }

  get status(): SubscriptionStatus {
    return this.props.status;
  }

  get subscriberId(): string | null | undefined {
    return this.props.subscriber_id;
  }

  get planToken(): string | null | undefined {
    return this.props.plan_token;
  }

  get amount(): number | null | undefined {
    return this.props.amount;
  }

  get currency(): string {
    return this.props.currency ?? "NGN";
  }

  get nextDueDate(): Date | null | undefined {
    return this.props.next_due_date;
  }

  get trialEndsAt(): Date | null | undefined {
    return this.props.trial_ends_at;
  }

  get cancelAtPeriodEnd(): boolean {
    return this.props.cancel_at_period_end ?? false;
  }

  get cancelledAt(): Date | null | undefined {
    return this.props.cancelled_at;
  }

  update(patch: Partial<SubscriptionProps>): Subscription {
    return new Subscription({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): SubscriptionProps {
    return { ...this.props };
  }

  toJSON(): SubscriptionData {
    return {
      id: this.props.id ?? "",
      plan: this.props.plan,
      status: this.props.status,
      amount: this.props.amount ?? null,
      currency: this.props.currency ?? "NGN",
      nextDueDate: this.props.next_due_date ?? null,
      trialEndsAt: this.props.trial_ends_at ?? null,
      cancelAtPeriodEnd: this.props.cancel_at_period_end ?? false,
      cancelledAt: this.props.cancelled_at ?? null,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
