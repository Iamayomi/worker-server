import {
  SubscriptionInvoiceProps,
  SubscriptionInvoiceData,
} from "../interface/subscription-invoice.interface";

export class SubscriptionInvoice {
  private constructor(private readonly props: SubscriptionInvoiceProps) {}

  static create(
    props: Omit<SubscriptionInvoiceProps, "id" | "created_at" | "updated_at">,
  ): SubscriptionInvoice {
    const now = new Date();
    return new SubscriptionInvoice({
      ...props,
      plan: props.plan || "free",
      status: props.status || "success",
      currency: props.currency || "NGN",
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: SubscriptionInvoiceProps): SubscriptionInvoice {
    return new SubscriptionInvoice({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get userId(): string {
    return this.props.user_id;
  }

  get txRef(): string | null | undefined {
    return this.props.tx_ref;
  }

  get transactionId(): string | null | undefined {
    return this.props.transaction_id;
  }

  snapshot(): SubscriptionInvoiceProps {
    return { ...this.props };
  }

  toJSON(): SubscriptionInvoiceData {
    return {
      id: this.props.id ?? "",
      txRef: this.props.tx_ref ?? null,
      transactionId: this.props.transaction_id ?? null,
      plan: this.props.plan ?? "free",
      amount: this.props.amount ?? null,
      currency: this.props.currency ?? "NGN",
      status: this.props.status ?? "success",
      paidAt: this.props.paid_at ?? null,
      createdAt: this.props.created_at,
    };
  }
}
