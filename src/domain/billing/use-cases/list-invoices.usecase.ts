import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { SubscriptionInvoiceRepository } from "@/infrastructure/database/billing/subscription-invoice.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { SubscriptionInvoiceData } from "../interface/subscription-invoice.interface";

export interface ListInvoicesOptions {
  page?: number;
  limit?: number;
}

export interface ListInvoicesResult {
  invoices: SubscriptionInvoiceData[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * ListInvoicesUseCase
 * Returns the billing/transaction history for the authenticated user.
 * Paginated (`page`/`limit`, default 1/50) so the result set stays bounded
 * and the user_id+created_at ordering remains cheap to serve.
 */
@Injectable()
export class ListInvoicesUseCase {
  private readonly logger = new StructuredLogger(ListInvoicesUseCase.name);

  constructor(private readonly invoiceRepo: SubscriptionInvoiceRepository) {}

  async execute(
    userId: string,
    options: ListInvoicesOptions = {},
  ): Promise<IApiResponse<ListInvoicesResult>> {
    try {
      const page = Math.max(1, options.page ?? 1);
      const limit = Math.min(100, Math.max(1, options.limit ?? 50));

      const { invoices, total } = await this.invoiceRepo.findByUserId(userId, {
        page,
        limit,
      });

      return ResponseBuilder.success({
        invoices: invoices.map(i => i.toJSON()),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      this.logger.error("List invoices failed", error);
      return ResponseBuilder.internalError("Failed to list invoices");
    }
  }
}
