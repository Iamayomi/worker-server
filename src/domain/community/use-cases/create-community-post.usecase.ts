import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityPostRepository } from "@/infrastructure/database/community/community-post.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  CommunityStatus,
  CommunityPostPolicy,
  CommunityPostStatus,
  CommunityMemberStatus,
  UserRole,
} from "@/common";
import { CommunityPost } from "../entities/community-post.entity";
import { PostResponseData } from "../interface/community.interface";

export interface CreateCommunityPostInput {
  communityId: string;
  content: string;
  mediaUrls?: string[];
  authorId: string;
  roles?: string[];
}

@Injectable()
export class CreateCommunityPostUseCase {
  private readonly logger = new StructuredLogger(
    CreateCommunityPostUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly postRepo: CommunityPostRepository,
  ) {}

  async execute(
    data: CreateCommunityPostInput,
  ): Promise<IApiResponse<PostResponseData>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      if (community.snapshotProps().status !== CommunityStatus.ACTIVE) {
        return ResponseBuilder.error(
          createPermissionDeniedError("This community is not active"),
        );
      }

      const membership =
        data.roles?.includes(UserRole.SUPER_ADMIN) ||
        data.roles?.includes(UserRole.ADMIN)
          ? undefined
          : await this.memberRepo.findByCommunityAndUser(
              data.communityId,
              data.authorId,
            );

      if (membership?.status === CommunityMemberStatus.BANNED) {
        return ResponseBuilder.error(
          createPermissionDeniedError("You are banned from this community"),
        );
      }

      const isMember =
        membership?.status === CommunityMemberStatus.ACTIVE ||
        community.snapshotProps().owner_id === data.authorId;

      const policy = community.snapshotProps().post_policy;
      if (!isMember && policy === CommunityPostPolicy.MEMBERS_ONLY) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "Join this community to post. This community only allows members to post",
          ),
        );
      }

      if (!data.content.trim()) {
        return ResponseBuilder.error(
          createBadRequestError("Post content is required"),
        );
      }

      const post = CommunityPost.create({
        community_id: data.communityId,
        author_id: data.authorId,
        content: data.content,
        media_urls: data.mediaUrls ?? [],
        is_member_post: isMember,
        status: CommunityPostStatus.PUBLISHED,
      });

      const saved = await this.postRepo.createFromDomain(post);

      this.logger.info("Community post created", {
        postId: saved.id,
        communityId: data.communityId,
        authorId: data.authorId,
        isMember,
      });

      const dataOut = await this.postRepo.findPostDataById(
        saved.id,
        data.authorId,
      );

      return ResponseBuilder.success({ post: dataOut }, "Post created");
    } catch (error) {
      this.logger.error("Create community post failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to create post"),
      );
    }
  }
}
