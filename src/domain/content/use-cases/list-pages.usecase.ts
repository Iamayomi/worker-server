import { Injectable } from "@nestjs/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PageRepository } from "@/infrastructure/database/content/page.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListPagesData } from "../interface/page.interface";
import { ContentStatus } from "@/common";

export interface ListPagesInput {
  page?: number;
  limit?: number;
  sort?: "newest" | "oldest";
  status?: ContentStatus;
}

@Injectable()
export class ListPagesUseCase {
  private readonly logger = new StructuredLogger(ListPagesUseCase.name);

  constructor(private readonly pageRepo: PageRepository) {}

  async execute(data: ListPagesInput): Promise<IApiResponse<ListPagesData>> {
    try {
      const page = data.page ?? 1;
      const limit = Math.min(data.limit ?? 50, 100);

      const { items, total } = await this.pageRepo.search({
        page,
        limit,
        sort: data.sort,
        status: data.status,
      });

      return ResponseBuilder.success(
        {
          pages: items.map(row => this.pageRepo.toData(row)),
          pagination: buildPaginationMeta(total, page, limit),
        },
        "Pages retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List pages failed", error);
      return ResponseBuilder.internalError("Failed to retrieve pages");
    }
  }
}
