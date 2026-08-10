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
  UserRole,
  CommunityMemberStatus,
} from "@/common";
import { ListPostsData } from "../interface/community.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

export interface ListCommunityPostsInput {
  communityId: string;
  page: number;
  limit: number;
  authorId?: string;
  viewerId?: string;
  roles?: string[];
}

@Injectable()
export class ListCommunityPostsUseCase {
  private readonly logger = new StructuredLogger(
    ListCommunityPostsUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly postRepo: CommunityPostRepository,
  ) {}

  async execute(
    data: ListCommunityPostsInput,
  ): Promise<IApiResponse<ListPostsData>> {
    try {
      const access = await this.checkAccess(data);
      if (access.error) return ResponseBuilder.error(access.error);

      const { posts, total } = await this.postRepo.listByCommunity(
        data.communityId,
        data.page,
        data.limit,
        data.viewerId,
        data.authorId,
      );

      return ResponseBuilder.success({
        posts,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("List community posts failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to list community posts"),
      );
    }
  }

  private async checkAccess(data: ListCommunityPostsInput) {
    const community = await this.communityRepo.findByIdDomain(data.communityId);
    if (!community) {
      return { error: createNotFoundError("Community", "id") };
    }

    const isStaff =
      data.roles?.includes(UserRole.SUPER_ADMIN) ||
      data.roles?.includes(UserRole.ADMIN) ||
      false;

    if (
      community.snapshotProps().status !== CommunityStatus.ACTIVE &&
      !isStaff
    ) {
      return {
        error: createPermissionDeniedError("This community is not active"),
      };
    }

    if (community.snapshotProps().visibility === CommunityVisibility.PRIVATE) {
      const membership =
        data.viewerId != null
          ? await this.memberRepo.findByCommunityAndUser(
              data.communityId,
              data.viewerId,
            )
          : null;
      if (!isStaff && membership?.status !== CommunityMemberStatus.ACTIVE) {
        return {
          error: createPermissionDeniedError(
            "This is a private community. Join to view posts",
          ),
        };
      }
    }

    return { error: undefined };
  }
}
