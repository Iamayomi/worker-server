import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommentRepository } from "@/infrastructure/database/community/comment.repository";
import { PostRepository } from "@/infrastructure/database/community/post.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityRole } from "@/infrastructure/database/community/community-member.entity";
import { DeleteCommentData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";

interface DeleteCommentInput {
  id: string;
  userId: string;
}

@Injectable()
export class DeleteCommentUseCase {
  private readonly logger = new StructuredLogger(DeleteCommentUseCase.name);

  constructor(
    private readonly commentRepo: CommentRepository,
    private readonly postRepo: PostRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: DeleteCommentInput,
  ): Promise<IApiResponse<DeleteCommentData>> {
    try {
      const commentEntity = await this.commentRepo.findById(data.id);
      if (!commentEntity)
        return ResponseBuilder.error(createNotFoundError("Comment", "id"));
      const comment = this.commentRepo.toDomain(commentEntity);

      if (comment.authorId !== data.userId) {
        const postEntity = await this.postRepo.findById(comment.postId);

        if (!postEntity)
          return ResponseBuilder.error(createNotFoundError("Post", "id"));

        const post = this.postRepo.toDomain(postEntity);

        const membership = await this.memberRepo.findByUserIdAndCommunityId(
          data.userId,
          post.communityId,
        );

        if (
          !membership ||
          (membership.role !== CommunityRole.ADMIN &&
            membership.role !== CommunityRole.MODERATOR)
        ) {
          return ResponseBuilder.error(
            createForbiddenError("Not authorized to delete this comment"),
          );
        }
      }

      await this.commentRepo.delete(data.id);

      return ResponseBuilder.success(
        { success: true },
        "Comment deleted successfully",
      );
    } catch (error) {
      this.logger.error("Failed to delete comment", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to delete comment");
    }
  }
}
