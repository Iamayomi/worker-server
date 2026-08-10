import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityPostRepository } from "@/infrastructure/database/community/community-post.repository";
import { CommunityPostLikeRepository } from "@/infrastructure/database/community/community-post-like.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { LikeResponseData } from "../interface/community.interface";

export interface UnlikeCommunityPostInput {
  postId: string;
  userId: string;
}

@Injectable()
export class UnlikeCommunityPostUseCase {
  private readonly logger = new StructuredLogger(
    UnlikeCommunityPostUseCase.name,
  );

  constructor(
    private readonly postRepo: CommunityPostRepository,
    private readonly likeRepo: CommunityPostLikeRepository,
  ) {}

  async execute(
    data: UnlikeCommunityPostInput,
  ): Promise<IApiResponse<LikeResponseData>> {
    try {
      const post = await this.postRepo.findByIdDomain(data.postId);
      if (!post) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      const removed = await this.likeRepo.removeByPostAndUser(
        data.postId,
        data.userId,
      );

      if (removed) {
        await this.postRepo.incrementCounter(data.postId, "like_count", -1);
      }

      const likeCount = await this.likeRepo.countByPost(data.postId);

      this.logger.info("Community post unliked", {
        postId: data.postId,
        userId: data.userId,
      });

      return ResponseBuilder.success(
        { postId: data.postId, liked: false, likeCount },
        "Post unliked",
      );
    } catch (error) {
      this.logger.error("Unlike community post failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to unlike post"),
      );
    }
  }
}
