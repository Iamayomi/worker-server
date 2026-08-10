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
import { EventResponseData } from "../interface/community.interface";

export interface GetCommunityEventInput {
  communityId: string;
  eventId: string;
  viewerId?: string;
  roles?: string[];
}

@Injectable()
export class GetCommunityEventUseCase {
  private readonly logger = new StructuredLogger(GetCommunityEventUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly eventRepo: CommunityEventRepository,
  ) {}

  async execute(
    data: GetCommunityEventInput,
  ): Promise<IApiResponse<EventResponseData>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      const event = await this.eventRepo.findByIdDomain(data.eventId);
      if (!event || event.community_id !== data.communityId) {
        return ResponseBuilder.error(createNotFoundError("Event", "id"));
      }

      const isStaff =
        data.roles?.includes(UserRole.SUPER_ADMIN) ||
        data.roles?.includes(UserRole.ADMIN) ||
        false;
      const isOrganizer = event.organizer_id === data.viewerId;

      if (
        event.status !== CommunityEventStatus.PUBLISHED &&
        !isStaff &&
        !isOrganizer
      ) {
        return ResponseBuilder.error(
          createPermissionDeniedError("This event is not available"),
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
        !isOrganizer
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

      const dataOut = await this.eventRepo.findEventDataById(
        data.eventId,
        data.viewerId,
      );
      if (!dataOut) {
        return ResponseBuilder.error(createNotFoundError("Event", "id"));
      }

      return ResponseBuilder.success({ event: dataOut });
    } catch (error) {
      this.logger.error("Get community event failed", error);
      return ResponseBuilder.error(createInternalError("Failed to get event"));
    }
  }
}
