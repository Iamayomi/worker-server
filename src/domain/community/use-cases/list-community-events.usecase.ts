import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityEventRepository } from "@/infrastructure/database/community/community-event.repository";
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
  CommunityEventStatus,
  UserRole,
  CommunityMemberStatus,
} from "@/common";
import { ListEventsData } from "../interface/community.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

export interface ListCommunityEventsInput {
  communityId: string;
  page: number;
  limit: number;
  upcoming?: boolean;
  past?: boolean;
  status?: CommunityEventStatus;
  viewerId?: string;
  roles?: string[];
}

@Injectable()
export class ListCommunityEventsUseCase {
  private readonly logger = new StructuredLogger(
    ListCommunityEventsUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly eventRepo: CommunityEventRepository,
  ) {}

  async execute(
    data: ListCommunityEventsInput,
  ): Promise<IApiResponse<ListEventsData>> {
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
              "This is a private community. Join to view events",
            ),
          );
        }
      }

      const { events, total } = await this.eventRepo.listByCommunity(
        data.communityId,
        {
          page: data.page,
          limit: data.limit,
          upcoming: data.upcoming,
          past: data.past,
          status: data.status,
          viewerId: data.viewerId,
        },
      );

      return ResponseBuilder.success({
        events,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("List community events failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to list events"),
      );
    }
  }
}
