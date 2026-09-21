import { InvoiceStatus } from "@/common";

export interface InvoiceProps {
  id?: string;
  user_id: string;
  subscription_id?: string | null;
  tx_ref?: string | null;
  flw_transaction_id?: string | null;
  plan: string;
  amount: number | null;
  currency: string;
  status: InvoiceStatus;
  paid_at?: Date | null;
  created_at?: Date;
  updated_at?: Date;
}

export class Invoice {
  private constructor(private readonly props: InvoiceProps) {}

  static create(props: InvoiceProps): Invoice {
    return new Invoice({ ...props });
  }

  static fromPersistence(props: InvoiceProps): Invoice {
    return new Invoice({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get user_id(): string {
    return this.props.user_id;
  }

  get tx_ref(): string | undefined {
    return this.props.tx_ref ?? undefined;
  }

  get amount(): number | null {
    return this.props.amount;
  }

  get status(): InvoiceStatus {
    return this.props.status;
  }

  markPaid(transactionId: string): Invoice {
    return new Invoice({
      ...this.props,
      status: InvoiceStatus.PAID,
      flw_transaction_id: transactionId,
      paid_at: new Date(),
      updated_at: new Date(),
    });
  }

  snapshot(): InvoiceProps {
    return { ...this.props };
  }

  toJSON(): {
    id: string;
    txRef: string | null;
    transactionId: string | null;
    plan: string;
    amount: number | null;
    currency: string;
    status: string;
    paidAt: Date | null;
    createdAt?: Date;
  } {
    return {
      id: this.props.id,
      txRef: this.props.tx_ref ?? null,
      transactionId: this.props.flw_transaction_id ?? null,
      plan: this.props.plan,
      amount: this.props.amount,
      currency: this.props.currency,
      status: this.props.status,
      paidAt: this.props.paid_at ?? null,
      createdAt: this.props.created_at,
    };
  }
}
