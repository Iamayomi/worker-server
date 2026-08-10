import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityPostRepository } from "@/infrastructure/database/community/community-post.repository";
import { CommunityPostLikeRepository } from "@/infrastructure/database/community/community-post-like.repository";
import {
  ResponseBuilder,
  createAlreadyExistsError,
  createInternalError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CommunityPostStatus } from "@/common";
import { CommunityPostLike } from "../entities/community-post-like.entity";
import { LikeResponseData } from "../interface/community.interface";

export interface LikeCommunityPostInput {
  postId: string;
  userId: string;
}

@Injectable()
export class LikeCommunityPostUseCase {
  private readonly logger = new StructuredLogger(LikeCommunityPostUseCase.name);

  constructor(
    private readonly postRepo: CommunityPostRepository,
    private readonly likeRepo: CommunityPostLikeRepository,
  ) {}

  async execute(
    data: LikeCommunityPostInput,
  ): Promise<IApiResponse<LikeResponseData>> {
    try {
      const post = await this.postRepo.findByIdDomain(data.postId);
      if (!post) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      if (post.status !== CommunityPostStatus.PUBLISHED) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      const existing = await this.likeRepo.findByPostAndUser(
        data.postId,
        data.userId,
      );
      if (existing) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Like",
            "user",
            "You already liked this post",
          ),
        );
      }

      await this.likeRepo.createFromDomain(
        CommunityPostLike.create({
          post_id: data.postId,
          user_id: data.userId,
        }),
      );
      await this.postRepo.incrementCounter(data.postId, "like_count", 1);

      const likeCount = await this.likeRepo.countByPost(data.postId);

      this.logger.info("Community post liked", {
        postId: data.postId,
        userId: data.userId,
      });

      return ResponseBuilder.success(
        { postId: data.postId, liked: true, likeCount },
        "Post liked",
      );
    } catch (error) {
      this.logger.error("Like community post failed", error);
      return ResponseBuilder.error(createInternalError("Failed to like post"));
    }
  }
}
