export interface SubscriptionInvoiceProps {
  id?: string;
  user_id: string;
  tx_ref?: string | null;
  transaction_id?: string | null;
  plan?: string;
  amount?: number | null;
  currency?: string;
  status?: string;
  paid_at?: Date | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface SubscriptionInvoiceData {
  id: string;
  txRef: string | null;
  transactionId: string | null;
  plan: string;
  amount: number | null;
  currency: string;
  status: string;
  paidAt: Date | null;
  createdAt?: Date;
}
