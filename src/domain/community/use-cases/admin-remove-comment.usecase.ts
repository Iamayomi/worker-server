import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityCommentRepository } from "@/infrastructure/database/community/community-comment.repository";
import { CommunityPostRepository } from "@/infrastructure/database/community/community-post.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CommunityCommentStatus } from "@/common";

export interface AdminRemoveCommentInput {
  commentId: string;
}

@Injectable()
export class AdminRemoveCommentUseCase {
  private readonly logger = new StructuredLogger(
    AdminRemoveCommentUseCase.name,
  );

  constructor(
    private readonly commentRepo: CommunityCommentRepository,
    private readonly postRepo: CommunityPostRepository,
  ) {}

  async execute(
    data: AdminRemoveCommentInput,
  ): Promise<IApiResponse<{ message: string }>> {
    try {
      const comment = await this.commentRepo.findByIdDomain(data.commentId);
      if (!comment) {
        return ResponseBuilder.error(createNotFoundError("Comment", "id"));
      }

      await this.commentRepo.setStatus(
        data.commentId,
        CommunityCommentStatus.REMOVED,
      );
      await this.postRepo.incrementCounter(
        comment.post_id,
        "comment_count",
        -1,
      );

      this.logger.info("Comment removed by admin", {
        commentId: data.commentId,
      });

      return ResponseBuilder.success(
        { message: "Comment removed" },
        "Comment removed",
      );
    } catch (error) {
      this.logger.error("Admin remove comment failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to remove comment"),
      );
    }
  }
}
