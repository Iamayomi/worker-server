import { Injectable } from "@nestjs/common";
import { InvoiceRepository } from "@/infrastructure/database/billing/invoice.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AdminListInvoicesData } from "../interface/admin-billing.interface";

export interface AdminListInvoicesInput {
  page: number;
  limit: number;
  status?: string;
}

@Injectable()
export class ListAdminInvoicesUseCase {
  constructor(private readonly invoiceRepo: InvoiceRepository) {}

  async execute(
    input: AdminListInvoicesInput,
  ): Promise<IApiResponse<AdminListInvoicesData>> {
    try {
      const safePage = Math.max(1, input.page);
      const safeLimit = Math.min(100, Math.max(1, input.limit));

      const { items, total } = await this.invoiceRepo.findAdminPaginated({
        page: safePage,
        limit: safeLimit,
        status: input.status,
      });

      return ResponseBuilder.success(
        {
          invoices: items,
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
