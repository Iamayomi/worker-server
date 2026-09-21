import { PlanType } from "@/common";

export interface AdminBillingSummaryData {
  summary: {
    totalSubscriptions: number;
    activeSubscriptions: number;
    trialingSubscriptions: number;
    canceledSubscriptions: number;
    mrr: number;
    totalRevenue: number;
    currency: string;
    totalInvoices: number;
    paidInvoices: number;
    pendingInvoices: number;
    failedInvoices: number;
  };
  planDistribution: Array<{ plan: PlanType; count: number }>;
  revenueByMonth: Array<{ month: string; value: number }>;
  webhooks: {
    total: number;
    processed: number;
    failed: number;
  };
}

export interface AdminInvoiceListItemData {
  id: string;
  userId: string;
  userEmail: string | null;
  plan: string;
  amount: number | null;
  currency: string;
  status: string;
  paidAt: Date | null;
  txRef: string | null;
  createdAt: Date;
}

export interface AdminListInvoicesData {
  invoices: AdminInvoiceListItemData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
