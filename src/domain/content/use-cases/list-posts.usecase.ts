import { Injectable } from "@nestjs/common";
import { PostStatus } from "@/common";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/content/post.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListPostsData } from "../interface/post.interface";

export interface ListPostsInput {
  query?: string;
  category?: string;
  tag?: string;
  status?: PostStatus;
  page?: number;
  limit?: number;
  sort?: "newest" | "oldest";
  includeUnpublished?: boolean;
}

/**
 * ListPostsUseCase
 * Public listing of published posts. Admin routes pass `includeUnpublished`
 * (enforced by the controller guard) to list posts across all statuses.
 */
@Injectable()
export class ListPostsUseCase {
  private readonly logger = new StructuredLogger(ListPostsUseCase.name);

  constructor(private readonly postRepo: PostRepository) {}

  async execute(data: ListPostsInput): Promise<IApiResponse<ListPostsData>> {
    try {
      const page = data.page ?? 1;
      const limit = Math.min(data.limit ?? 12, 100);

      const { items, total } = await this.postRepo.search({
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
          posts: items.map(row => this.postRepo.toData(row)),
          pagination: buildPaginationMeta(total, page, limit),
        },
        "Posts retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List posts failed", error);
      return ResponseBuilder.internalError("Failed to retrieve posts");
    }
  }
}
