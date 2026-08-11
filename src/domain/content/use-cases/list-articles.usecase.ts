import { Injectable } from "@nestjs/common";
import { ContentStatus } from "@/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ArticleRepository } from "@/infrastructure/database/content/article.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListArticlesData } from "../interface/article.interface";

export interface ListArticlesInput {
  query?: string;
  category?: string;
  tag?: string;
  status?: ContentStatus;
  page?: number;
  limit?: number;
  sort?: "newest" | "oldest";
  includeUnpublished?: boolean;
}

/**
 * ListArticlesUseCase
 * Public listing of published articles. Admin routes pass `includeUnpublished`
 * (enforced by the controller guard) to list articles across all statuses.
 */
@Injectable()
export class ListArticlesUseCase {
  private readonly logger = new StructuredLogger(ListArticlesUseCase.name);

  constructor(private readonly articleRepo: ArticleRepository) {}

  async execute(
    data: ListArticlesInput,
  ): Promise<IApiResponse<ListArticlesData>> {
    try {
      const page = data.page ?? 1;
      const limit = Math.min(data.limit ?? 12, 100);

      const { items, total } = await this.articleRepo.search({
        query: data.query,
        category: data.category,
        tag: data.tag,
        status: data.status,
        includeUnpublished: data.includeUnpublished,
        page,
        limit,
        sort: data.sort,
      });

      return ResponseBuilder.success(
        {
          articles: items.map(row => this.articleRepo.toData(row)),
          pagination: buildPaginationMeta(total, page, limit),
        },
        "Articles retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List articles failed", error);
      return ResponseBuilder.internalError("Failed to retrieve articles");
    }
  }
}
