import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  CommunityRole,
  CommunityStatus,
  CommunityVisibility,
  UserRole,
  CommunityMemberStatus,
} from "@/common";
import { ListMembersData } from "../interface/community.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

export interface ListCommunityMembersInput {
  communityId: string;
  page: number;
  limit: number;
  role?: CommunityRole;
  viewerId?: string;
  roles?: string[];
}

@Injectable()
export class ListCommunityMembersUseCase {
  private readonly logger = new StructuredLogger(
    ListCommunityMembersUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: ListCommunityMembersInput,
  ): Promise<IApiResponse<ListMembersData>> {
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

      if (
        community.snapshotProps().status !== CommunityStatus.ACTIVE &&
        !isStaff
      ) {
        return ResponseBuilder.error(
          createPermissionDeniedError("This community is not active"),
        );
      }

      if (
        community.snapshotProps().visibility === CommunityVisibility.PRIVATE
      ) {
        const membership =
          data.viewerId != null
            ? await this.memberRepo.findByCommunityAndUser(
                data.communityId,
                data.viewerId,
              )
            : null;
        if (!isStaff && membership?.status !== CommunityMemberStatus.ACTIVE) {
          return ResponseBuilder.error(
            createPermissionDeniedError(
              "This is a private community. Join to view its members",
            ),
          );
        }
      }

      const { members, total } = await this.memberRepo.listMembers(
        data.communityId,
        data.page,
        data.limit,
        data.role,
      );

      return ResponseBuilder.success({
        members,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("List community members failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to list community members"),
      );
    }
  }
}
