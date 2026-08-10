import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityPostRepository } from "@/infrastructure/database/community/community-post.repository";
import { CommunityCommentRepository } from "@/infrastructure/database/community/community-comment.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CommunityRole, UserRole, CommunityMemberStatus } from "@/common";
import { CommunityCommentStatus } from "@/common";

export interface DeleteCommunityCommentInput {
  communityId: string;
  postId: string;
  commentId: string;
  actorId: string;
  roles?: string[];
}

@Injectable()
export class DeleteCommunityCommentUseCase {
  private readonly logger = new StructuredLogger(
    DeleteCommunityCommentUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly postRepo: CommunityPostRepository,
    private readonly commentRepo: CommunityCommentRepository,
  ) {}

  async execute(
    data: DeleteCommunityCommentInput,
  ): Promise<IApiResponse<{ message: string }>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      const post = await this.postRepo.findByIdDomain(data.postId);
      if (!post || post.community_id !== data.communityId) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      const comment = await this.commentRepo.findByIdDomain(data.commentId);
      if (!comment || comment.snapshot().post_id !== data.postId) {
        return ResponseBuilder.error(createNotFoundError("Comment", "id"));
      }

      const canModerate = await this.canModerate(
        data,
        community.snapshotProps().owner_id,
      );
      const isAuthor = comment.snapshot().author_id === data.actorId;

      if (!isAuthor && !canModerate) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "Only the author or a community moderator can delete this comment",
          ),
        );
      }

      await this.commentRepo.setStatus(
        data.commentId,
        CommunityCommentStatus.REMOVED,
      );
      await this.postRepo.incrementCounter(data.postId, "comment_count", -1);

      this.logger.info("Community comment deleted", {
        commentId: data.commentId,
        actorId: data.actorId,
      });

      return ResponseBuilder.success(
        { message: "Comment deleted" },
        "Comment deleted",
      );
    } catch (error) {
      this.logger.error("Delete community comment failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to delete comment"),
      );
    }
  }

  private async canModerate(
    data: DeleteCommunityCommentInput,
    ownerId: string,
  ): Promise<boolean> {
    const isStaff =
      data.roles?.includes(UserRole.SUPER_ADMIN) ||
      data.roles?.includes(UserRole.ADMIN) ||
      false;
    if (isStaff || ownerId === data.actorId) return true;

    const membership = await this.memberRepo.findByCommunityAndUser(
      data.communityId,
      data.actorId,
    );
    return (
      membership?.status === CommunityMemberStatus.ACTIVE &&
      (membership.role === CommunityRole.ADMIN ||
        membership.role === CommunityRole.MODERATOR)
    );
  }
}
