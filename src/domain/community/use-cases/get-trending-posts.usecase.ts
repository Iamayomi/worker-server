import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityPostRepository } from "@/infrastructure/database/community/community-post.repository";
import { ResponseBuilder, createInternalError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { TrendingData } from "../interface/community.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

export interface GetTrendingPostsInput {
  page: number;
  limit: number;
  viewerId?: string;
}

@Injectable()
export class GetTrendingPostsUseCase {
  private readonly logger = new StructuredLogger(GetTrendingPostsUseCase.name);

  constructor(private readonly postRepo: CommunityPostRepository) {}

  async execute(
    data: GetTrendingPostsInput,
  ): Promise<IApiResponse<TrendingData>> {
    try {
      const { posts, total } = await this.postRepo.listTrending(
        data.page,
        data.limit,
        data.viewerId,
      );

      return ResponseBuilder.success({
        posts,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("Get trending posts failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to load trending posts"),
      );
    }
  }
}
