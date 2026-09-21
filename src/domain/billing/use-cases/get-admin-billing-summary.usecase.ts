import { Injectable } from "@nestjs/common";
import { SubscriptionRepository } from "@/infrastructure/database/billing/subscription.repository";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { WebhookReceiptRepository } from "@/infrastructure/database/billing/webhook-receipt.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AdminBillingSummaryData } from "../interface/admin-billing.interface";

const DEFAULT_MONTHS = 6;
const MAX_MONTHS = 12;

@Injectable()
export class GetAdminBillingSummaryUseCase {
  constructor(
    private readonly subscriptionRepo: SubscriptionRepository,
    private readonly invoiceRepo: InvoiceRepository,
    private readonly receiptRepo: WebhookReceiptRepository,
  ) {}

  async execute(
    days = DEFAULT_MONTHS,
  ): Promise<IApiResponse<AdminBillingSummaryData>> {
    try {
      const months = Math.min(MAX_MONTHS, Math.max(1, days));

      const [subs, invoices, webhooks] = await Promise.all([
        this.subscriptionRepo.findAdminSummary(),
        this.invoiceRepo.findAdminSummary(months),
        this.receiptRepo.findSummary(),
      ]);

      const data: AdminBillingSummaryData = {
        summary: {
          totalSubscriptions: subs.total,
          activeSubscriptions: subs.active,
          trialingSubscriptions: subs.trialing,
          canceledSubscriptions: subs.canceled,
          mrr: subs.mrr,
          totalRevenue: invoices.totalRevenue,
          currency: "NGN",
          totalInvoices: invoices.total,
          paidInvoices: invoices.paid,
          pendingInvoices: invoices.pending,
          failedInvoices: invoices.failed,
        },
        planDistribution: subs.planDistribution,
        revenueByMonth: invoices.revenueByMonth,
        webhooks,
      };

      return ResponseBuilder.success(data, "Billing summary retrieved");
    } catch {
      return ResponseBuilder.internalError(
        "Failed to load admin billing summary",
      );
    }
  }
}
