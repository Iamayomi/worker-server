import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityPostRepository } from "@/infrastructure/database/community/community-post.repository";
import { CommunityCommentRepository } from "@/infrastructure/database/community/community-comment.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/infrastructure/database/notification/notification.entity";
import {
  ResponseBuilder,
  createBadRequestError,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  CommunityPostStatus,
  CommunityVisibility,
  CommunityMemberStatus,
  UserRole,
} from "@/common";
import { CommunityComment } from "../entities/community-comment.entity";
import { CommentResponseData } from "../interface/community.interface";

export interface CreateCommunityCommentInput {
  communityId: string;
  postId: string;
  content: string;
  authorId: string;
  roles?: string[];
}

@Injectable()
export class CreateCommunityCommentUseCase {
  private readonly logger = new StructuredLogger(
    CreateCommunityCommentUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly postRepo: CommunityPostRepository,
    private readonly commentRepo: CommunityCommentRepository,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  async execute(
    data: CreateCommunityCommentInput,
  ): Promise<IApiResponse<CommentResponseData>> {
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

      if (post.status !== CommunityPostStatus.PUBLISHED) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      const isStaff =
        data.roles?.includes(UserRole.SUPER_ADMIN) ||
        data.roles?.includes(UserRole.ADMIN) ||
        false;

      const membership =
        data.authorId != null
          ? await this.memberRepo.findByCommunityAndUser(
              data.communityId,
              data.authorId,
            )
          : null;

      if (membership?.status === CommunityMemberStatus.BANNED) {
        return ResponseBuilder.error(
          createPermissionDeniedError("You are banned from this community"),
        );
      }

      if (
        community.snapshotProps().visibility === CommunityVisibility.PRIVATE &&
        !isStaff &&
        membership?.status !== CommunityMemberStatus.ACTIVE
      ) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "This is a private community. Join to comment",
          ),
        );
      }

      if (!data.content.trim()) {
        return ResponseBuilder.error(
          createBadRequestError("Comment content is required"),
        );
      }

      const comment = CommunityComment.create({
        post_id: data.postId,
        author_id: data.authorId,
        content: data.content,
      });

      const saved = await this.commentRepo.createFromDomain(comment);
      await this.postRepo.incrementCounter(data.postId, "comment_count", 1);

      if (post.author_id !== data.authorId) {
        await this.notifyPostAuthor(
          post.author_id,
          data.communityId,
          data.postId,
        );
      }

      const commentData = saved.toData();
      commentData.author = {
        userId: data.authorId,
        name: "You",
        avatarUrl: null,
      };

      this.logger.info("Community comment created", {
        commentId: saved.id,
        postId: data.postId,
        authorId: data.authorId,
      });

      return ResponseBuilder.success({ comment: commentData }, "Comment added");
    } catch (error) {
      this.logger.error("Create community comment failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to add comment"),
      );
    }
  }

  private async notifyPostAuthor(
    postAuthorId: string,
    communityId: string,
    postId: string,
  ): Promise<void> {
    try {
      await this.notificationHandler.createInAppNotification({
        userId: postAuthorId,
        category: NotificationCategory.COMMUNITY,
        title: "New comment on your post",
        message: "Someone commented on your community post",
        metadata: { communityId, postId },
      });
    } catch (error) {
      this.logger.error("Failed to notify post author", error);
    }
  }
}
