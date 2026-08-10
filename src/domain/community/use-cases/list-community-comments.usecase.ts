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
import {
  CommunityPostStatus,
  CommunityVisibility,
  UserRole,
  CommunityMemberStatus,
} from "@/common";
import { ListCommentsData } from "../interface/community.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

export interface ListCommunityCommentsInput {
  communityId: string;
  postId: string;
  page: number;
  limit: number;
  viewerId?: string;
  roles?: string[];
}

@Injectable()
export class ListCommunityCommentsUseCase {
  private readonly logger = new StructuredLogger(
    ListCommunityCommentsUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly postRepo: CommunityPostRepository,
    private readonly commentRepo: CommunityCommentRepository,
  ) {}

  async execute(
    data: ListCommunityCommentsInput,
  ): Promise<IApiResponse<ListCommentsData>> {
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

      if (
        community.snapshotProps().visibility === CommunityVisibility.PRIVATE &&
        !isStaff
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
              "This is a private community. Join to view comments",
            ),
          );
        }
      }

      const { comments, total } = await this.commentRepo.listByPost(
        data.postId,
        data.page,
        data.limit,
      );

      return ResponseBuilder.success({
        comments,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("List community comments failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to list comments"),
      );
    }
  }
}
