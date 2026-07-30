import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommentRepository } from "@/infrastructure/database/community/comment.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityRole } from "@/infrastructure/database/community/community-member.entity";
import { UpdateCommentData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder, createNotFoundError, createForbiddenError } from "@/common/responses";

interface UpdateCommentInput {
  id: string;
  userId: string;
  content: string;
}

@Injectable()
export class UpdateCommentUseCase {
  private readonly logger = new StructuredLogger(UpdateCommentUseCase.name);

  constructor(
    private readonly commentRepo: CommentRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(data: UpdateCommentInput): Promise<IApiResponse<UpdateCommentData>> {
    try {
      const commentEntity = await this.commentRepo.findById(data.id);
      if (!commentEntity) return ResponseBuilder.error(createNotFoundError("Comment", "id"));

      const comment = this.commentRepo.toDomain(commentEntity);

      if (comment.authorId !== data.userId) {
        const membership = await this.memberRepo.findByUserIdAndCommunityId(data.userId, comment.postId);
        if (!membership || (membership.role !== CommunityRole.ADMIN && membership.role !== CommunityRole.MODERATOR)) {
          return ResponseBuilder.error(createForbiddenError("Not authorized to update this comment"));
        }
      }

      const updated = comment.update({ content: data.content });
      const saved = await this.commentRepo.save(updated);

      this.logger.info("Comment updated", { id: data.id });

      return ResponseBuilder.success(saved.toJSON(), "Comment updated successfully");
    } catch (error) {
      this.logger.error("Failed to update comment", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to update comment");
    }
  }
}
