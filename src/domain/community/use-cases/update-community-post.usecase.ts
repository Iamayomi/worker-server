import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityPostRepository } from "@/infrastructure/database/community/community-post.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CommunityRole, UserRole, CommunityMemberStatus } from "@/common";
import { PostResponseData } from "../interface/community.interface";

export interface UpdateCommunityPostInput {
  communityId: string;
  postId: string;
  content?: string;
  mediaUrls?: string[];
  actorId: string;
  roles?: string[];
}

@Injectable()
export class UpdateCommunityPostUseCase {
  private readonly logger = new StructuredLogger(
    UpdateCommunityPostUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly postRepo: CommunityPostRepository,
  ) {}

  async execute(
    data: UpdateCommunityPostInput,
  ): Promise<IApiResponse<PostResponseData>> {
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

      const canModerate = await this.canModerate(
        data,
        community.snapshotProps().owner_id,
      );
      const isAuthor = post.author_id === data.actorId;

      if (!isAuthor && !canModerate) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "Only the author or a community moderator can update this post",
          ),
        );
      }

      const updated = post.update({
        content: data.content ?? post.snapshot().content,
        media_urls: data.mediaUrls ?? post.snapshot().media_urls,
      });

      await this.postRepo.saveDomain(updated);

      const dataOut = await this.postRepo.findPostDataById(
        data.postId,
        data.actorId,
      );

      return ResponseBuilder.success({ post: dataOut }, "Post updated");
    } catch (error) {
      this.logger.error("Update community post failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to update post"),
      );
    }
  }

  private async canModerate(
    data: UpdateCommunityPostInput,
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
