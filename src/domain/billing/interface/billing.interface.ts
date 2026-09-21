import { PlanType, BillingInterval } from "@/common";

/**
 * Result of initializing a Flutterwave payment plan subscription.
 */
export interface InitCheckoutData {
  checkoutUrl: string;
  txRef: string;
}

/**
 * A single subscription invoice.
 */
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

export interface ListInvoicesResponse {
  invoices: SubscriptionInvoiceData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Raw Flutterwave webhook event forwarded to the billing use case.
 */
export interface FlutterwaveWebhookPayload {
  id?: number;
  txRef?: string;
  tx_ref?: string;
  flwRef?: string;
  amount?: number;
  currency?: string;
  status?: string;
  plan?: string;
  customer?: { email?: string; id?: number };
  [key: string]: unknown;
}

export interface HandleWebhookInput {
  payload: FlutterwaveWebhookPayload;
  signature: string;
}

export interface HandleWebhookResult {
  accepted: boolean;
  reason?: string;
}

export interface InitCheckoutInput {
  userId: string;
  plan: PlanType;
  interval: BillingInterval;
}

export interface PlanDefinition {
  plan: PlanType;
  interval: BillingInterval;
  planId: string | undefined;
  amount: number;
  currency: string;
  description: string;
}
