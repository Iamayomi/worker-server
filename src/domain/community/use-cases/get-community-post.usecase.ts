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
import {
  CommunityStatus,
  CommunityVisibility,
  CommunityPostStatus,
  UserRole,
  CommunityMemberStatus,
} from "@/common";
import { PostResponseData } from "../interface/community.interface";

export interface GetCommunityPostInput {
  communityId: string;
  postId: string;
  viewerId?: string;
  roles?: string[];
}

@Injectable()
export class GetCommunityPostUseCase {
  private readonly logger = new StructuredLogger(GetCommunityPostUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly postRepo: CommunityPostRepository,
  ) {}

  async execute(
    data: GetCommunityPostInput,
  ): Promise<IApiResponse<PostResponseData>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      const isStaff =
        data.roles?.includes(UserRole.SUPER_ADMIN) ||
        data.roles?.includes(UserRole.ADMIN) ||
        false;

      const post = await this.postRepo.findByIdDomain(data.postId);
      if (!post || post.community_id !== data.communityId) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      const isAuthor = post.author_id === data.viewerId;

      if (
        post.status !== CommunityPostStatus.PUBLISHED &&
        !isStaff &&
        !isAuthor
      ) {
        return ResponseBuilder.error(
          createPermissionDeniedError("This post is not available"),
        );
      }

      if (
        community.snapshotProps().status !== CommunityStatus.ACTIVE &&
        !isStaff
      ) {
        return ResponseBuilder.error(
          createPermissionDeniedError("This community is not active"),
        );
      }

      if (
        community.snapshotProps().visibility === CommunityVisibility.PRIVATE &&
        !isStaff &&
        !isAuthor
      ) {
        const membership =
          data.viewerId != null
            ? await this.memberRepo.findByCommunityAndUser(
                data.communityId,
                data.viewerId,
              )
            : null;
        if (membership?.status !== CommunityMemberStatus.ACTIVE) {
          return ResponseBuilder.error(
            createPermissionDeniedError(
              "This is a private community. Join to view posts",
            ),
          );
        }
      }

      const dataOut = await this.postRepo.findPostDataById(
        data.postId,
        data.viewerId,
      );
      if (!dataOut) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      return ResponseBuilder.success({ post: dataOut });
    } catch (error) {
      this.logger.error("Get community post failed", error);
      return ResponseBuilder.error(createInternalError("Failed to get post"));
    }
  }
}
