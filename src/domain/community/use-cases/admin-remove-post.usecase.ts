import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityPostRepository } from "@/infrastructure/database/community/community-post.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CommunityPostStatus } from "@/common";

export interface AdminRemovePostInput {
  postId: string;
}

@Injectable()
export class AdminRemovePostUseCase {
  private readonly logger = new StructuredLogger(AdminRemovePostUseCase.name);

  constructor(private readonly postRepo: CommunityPostRepository) {}

  async execute(
    data: AdminRemovePostInput,
  ): Promise<IApiResponse<{ message: string }>> {
    try {
      const post = await this.postRepo.findByIdDomain(data.postId);
      if (!post) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      await this.postRepo.setStatus(data.postId, CommunityPostStatus.REMOVED);

      this.logger.info("Post removed by admin", { postId: data.postId });

      return ResponseBuilder.success(
        { message: "Post removed" },
        "Post removed",
      );
    } catch (error) {
      this.logger.error("Admin remove post failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to remove post"),
      );
    }
  }
}
