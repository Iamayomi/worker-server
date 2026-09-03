import { Injectable } from "@nestjs/common";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListInvoicesResponse } from "../interface/billing.interface";

@Injectable()
export class ListInvoicesUseCase {
  constructor(private readonly invoiceRepo: InvoiceRepository) {}

  async execute(
    userId: string,
    page: number,
    limit: number,
  ): Promise<IApiResponse<ListInvoicesResponse>> {
    try {
      const safePage = Math.max(1, page);
      const safeLimit = Math.min(100, Math.max(1, limit));

      const { invoices, total } = await this.invoiceRepo.findByUserIdPaginated(
        userId,
        safePage,
        safeLimit,
      );

      return ResponseBuilder.success(
        {
          invoices: invoices.map(i => i.toJSON()),
          pagination: {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages: Math.ceil(total / safeLimit),
          },
        },
        "Invoices retrieved",
      );
    } catch {
      return ResponseBuilder.internalError("Failed to retrieve invoices");
    }
  }
}
