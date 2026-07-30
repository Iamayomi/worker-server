import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/community/post.repository";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { Post } from "../entities/post.entity";
import { ListPostsData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder } from "@/common/responses";

interface ListPostsInput {
  communityId: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class ListPostsUseCase {
  private readonly logger = new StructuredLogger(ListPostsUseCase.name);

  constructor(
    private readonly postRepo: PostRepository,
  ) {}

  async execute(data: ListPostsInput): Promise<IApiResponse<ListPostsData>> {
    try {
      const { items, total } = await this.postRepo.findByCommunityId(
        data.communityId,
        { page: data.page, limit: data.limit },
      );
      const mappedItems = items.map(item => Post.fromPersistence(item).toJSON());
      return ResponseBuilder.success(
        {
          items: mappedItems,
          pagination: buildPaginationMeta(
            total,
            data.page || 1,
            data.limit || 20,
          ),
        },
        "Posts retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Failed to list posts", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to list posts");
    }
  }
}
