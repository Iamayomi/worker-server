import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityEventRepository } from "@/infrastructure/database/community/community-event.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  CommunityEventType,
  CommunityEventStatus,
  CommunityRole,
  UserRole,
  CommunityMemberStatus,
} from "@/common";
import { EventResponseData } from "../interface/community.interface";

export interface UpdateCommunityEventInput {
  communityId: string;
  eventId: string;
  title?: string;
  description?: string;
  eventType?: CommunityEventType;
  location?: string;
  meetLink?: string;
  startsAt?: Date;
  endsAt?: Date;
  maxAttendees?: number;
  actorId: string;
  roles?: string[];
}

@Injectable()
export class UpdateCommunityEventUseCase {
  private readonly logger = new StructuredLogger(
    UpdateCommunityEventUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly eventRepo: CommunityEventRepository,
  ) {}

  async execute(
    data: UpdateCommunityEventInput,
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

      if (event.status === CommunityEventStatus.CANCELLED) {
        return ResponseBuilder.error(
          createBadRequestError("Cancelled events cannot be updated"),
        );
      }

      const canManage = await this.canManage(
        data,
        community.snapshotProps().owner_id,
      );
      const isOrganizer = event.organizer_id === data.actorId;

      if (!isOrganizer && !canManage) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "Only the organizer or a community admin can update this event",
          ),
        );
      }

      const props = event.snapshot();
      const eventType = data.eventType ?? props.event_type;

      if (
        (eventType === CommunityEventType.IN_PERSON ||
          eventType === CommunityEventType.HYBRID) &&
        (data.location ?? props.location ?? "").trim().length === 0
      ) {
        return ResponseBuilder.error(
          createBadRequestError(
            "In-person and hybrid events require a physical location",
            "location",
          ),
        );
      }
      if (
        (eventType === CommunityEventType.ONLINE ||
          eventType === CommunityEventType.HYBRID) &&
        (data.meetLink ?? props.meet_link ?? "").trim().length === 0
      ) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Online and hybrid events require a video call link",
            "meetLink",
          ),
        );
      }

      const updated = event.update({
        title: data.title ?? props.title,
        description:
          data.description !== undefined ? data.description : props.description,
        event_type: eventType,
        location: data.location !== undefined ? data.location : props.location,
        meet_link:
          data.meetLink !== undefined ? data.meetLink : props.meet_link,
        starts_at: data.startsAt ?? props.starts_at,
        ends_at: data.endsAt !== undefined ? data.endsAt : props.ends_at,
        max_attendees:
          data.maxAttendees !== undefined
            ? data.maxAttendees
            : props.max_attendees,
      });

      await this.eventRepo.saveDomain(updated);

      const dataOut = await this.eventRepo.findEventDataById(
        data.eventId,
        data.actorId,
      );

      return ResponseBuilder.success({ event: dataOut }, "Event updated");
    } catch (error) {
      this.logger.error("Update community event failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to update event"),
      );
    }
  }

  private async canManage(
    data: UpdateCommunityEventInput,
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
