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
  CommunityRole,
  CommunityEventStatus,
  UserRole,
  CommunityMemberStatus,
} from "@/common";

export interface CancelCommunityEventInput {
  communityId: string;
  eventId: string;
  actorId: string;
  roles?: string[];
}

@Injectable()
export class CancelCommunityEventUseCase {
  private readonly logger = new StructuredLogger(
    CancelCommunityEventUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly eventRepo: CommunityEventRepository,
  ) {}

  async execute(
    data: CancelCommunityEventInput,
  ): Promise<IApiResponse<{ message: string }>> {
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

      const canManage = await this.canManage(
        data,
        community.snapshotProps().owner_id,
      );
      const isOrganizer = event.organizer_id === data.actorId;

      if (!isOrganizer && !canManage) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "Only the organizer or a community admin can cancel this event",
          ),
        );
      }

      await this.eventRepo.setStatus(
        data.eventId,
        CommunityEventStatus.CANCELLED,
      );

      this.logger.info("Community event cancelled", {
        eventId: data.eventId,
        actorId: data.actorId,
      });

      return ResponseBuilder.success(
        { message: "Event cancelled" },
        "Event cancelled",
      );
    } catch (error) {
      this.logger.error("Cancel community event failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to cancel event"),
      );
    }
  }

  private async canManage(
    data: CancelCommunityEventInput,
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
