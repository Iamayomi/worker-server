import { PlanType, SubscriptionStatus, BillingInterval } from "@/common";

export interface SubscriptionProps {
  id?: string;
  user_id: string;
  plan: PlanType;
  status: SubscriptionStatus;
  interval: BillingInterval;
  amount: number | null;
  currency: string;
  flw_subscription_id?: string | null;
  flw_plan_id?: string | null;
  tx_ref?: string | null;
  current_period_start?: Date | null;
  current_period_end?: Date | null;
  cancel_at_period_end: boolean;
  trial_ends_at?: Date | null;
  cancelled_at?: Date | null;
  created_at?: Date;
  updated_at?: Date;
}

export class Subscription {
  private constructor(private readonly props: SubscriptionProps) {}

  static create(props: SubscriptionProps): Subscription {
    return new Subscription({ ...props });
  }

  static fromPersistence(props: SubscriptionProps): Subscription {
    return new Subscription({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get plan(): PlanType {
    return this.props.plan;
  }

  get status(): SubscriptionStatus {
    return this.props.status;
  }

  get interval(): BillingInterval {
    return this.props.interval;
  }

  get amount(): number | null {
    return this.props.amount;
  }

  get currency(): string {
    return this.props.currency;
  }

  get tx_ref(): string | undefined {
    return this.props.tx_ref ?? undefined;
  }

  get cancel_at_period_end(): boolean {
    return this.props.cancel_at_period_end;
  }

  get current_period_end(): Date | undefined {
    return this.props.current_period_end ?? undefined;
  }

  get current_period_start(): Date | undefined {
    return this.props.current_period_start ?? undefined;
  }

  get cancelled_at(): Date | undefined {
    return this.props.cancelled_at ?? undefined;
  }

  get trial_ends_at(): Date | undefined {
    return this.props.trial_ends_at ?? undefined;
  }

  isActive(): boolean {
    return (
      this.props.status === SubscriptionStatus.ACTIVE ||
      this.props.status === SubscriptionStatus.TRIALING
    );
  }

  markCancelled(cancelAtPeriodEnd: boolean): Subscription {
    return new Subscription({
      ...this.props,
      cancel_at_period_end: cancelAtPeriodEnd,
      cancelled_at: cancelAtPeriodEnd ? undefined : new Date(),
      status: cancelAtPeriodEnd
        ? this.props.status
        : SubscriptionStatus.CANCELED,
      updated_at: new Date(),
    });
  }

  markActive(plan: PlanType): Subscription {
    return new Subscription({
      ...this.props,
      plan,
      status: SubscriptionStatus.ACTIVE,
      cancel_at_period_end: false,
      cancelled_at: undefined,
      updated_at: new Date(),
    });
  }

  snapshot(): SubscriptionProps {
    return { ...this.props };
  }

  toJSON(): {
    id: string;
    plan: PlanType;
    status: SubscriptionStatus;
    amount: number | null;
    currency: string;
    nextDueDate: Date | null;
    trialEndsAt: Date | null;
    cancelAtPeriodEnd: boolean;
    cancelledAt: Date | null;
    createdAt?: Date;
    updatedAt?: Date;
  } {
    return {
      id: this.props.id,
      plan: this.props.plan,
      status: this.props.status,
      amount: this.props.amount,
      currency: this.props.currency,
      nextDueDate: this.props.current_period_end ?? null,
      trialEndsAt: this.props.trial_ends_at ?? null,
      cancelAtPeriodEnd: this.props.cancel_at_period_end,
      cancelledAt: this.props.cancelled_at ?? null,
      createdAt: this.props.created_at,
      updatedAt: this.props.updated_at,
    };
  }
}
