import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/community/post.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { Post } from "../entities/post.entity";
import { FeedData, PostData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder } from "@/common/responses";

interface GetFeedInput {
  userId: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class GetFeedUseCase {
  private readonly logger = new StructuredLogger(GetFeedUseCase.name);

  constructor(
    private readonly postRepo: PostRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(data: GetFeedInput): Promise<IApiResponse<FeedData>> {
    try {
      const communityIds = await this.memberRepo.findCommunityIdsByUserId(
        data.userId,
      );
      const { items, total } = await this.postRepo.findByCommunityIds(
        communityIds,
        { page: data.page, limit: data.limit },
      );
      const posts = items.map(item => Post.fromPersistence(item).toJSON());
      return ResponseBuilder.success(
        { posts, pagination: buildPaginationMeta(total, data.page || 1, data.limit || 20) },
        "Feed retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Failed to get feed", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to get feed");
    }
  }
}
