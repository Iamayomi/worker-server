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
  CommunityStatus,
  CommunityEventType,
  CommunityMemberStatus,
  UserRole,
} from "@/common";
import { CommunityEvent } from "../entities/community-event.entity";
import { EventResponseData } from "../interface/community.interface";

export interface CreateCommunityEventInput {
  communityId: string;
  title: string;
  description?: string;
  eventType: CommunityEventType;
  location?: string;
  meetLink?: string;
  startsAt: Date;
  endsAt?: Date;
  maxAttendees?: number;
  organizerId: string;
  roles?: string[];
}

@Injectable()
export class CreateCommunityEventUseCase {
  private readonly logger = new StructuredLogger(
    CreateCommunityEventUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
    private readonly eventRepo: CommunityEventRepository,
  ) {}

  async execute(
    data: CreateCommunityEventInput,
  ): Promise<IApiResponse<EventResponseData>> {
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

      const isStaff =
        data.roles?.includes(UserRole.SUPER_ADMIN) ||
        data.roles?.includes(UserRole.ADMIN) ||
        false;

      if (!isStaff) {
        const membership = await this.memberRepo.findByCommunityAndUser(
          data.communityId,
          data.organizerId,
        );
        if (membership?.status === CommunityMemberStatus.BANNED) {
          return ResponseBuilder.error(
            createPermissionDeniedError("You are banned from this community"),
          );
        }
        if (membership?.status !== CommunityMemberStatus.ACTIVE) {
          return ResponseBuilder.error(
            createPermissionDeniedError(
              "Join this community to organize events",
            ),
          );
        }
      }

      const validation = this.validateEvent(data);
      if (validation) return ResponseBuilder.error(validation);

      const event = CommunityEvent.create({
        community_id: data.communityId,
        organizer_id: data.organizerId,
        title: data.title,
        description: data.description,
        event_type: data.eventType,
        location: data.location,
        meet_link: data.meetLink,
        starts_at: data.startsAt,
        ends_at: data.endsAt,
        max_attendees: data.maxAttendees,
      });

      const saved = await this.eventRepo.createFromDomain(event);

      this.logger.info("Community event created", {
        eventId: saved.id,
        communityId: data.communityId,
        organizerId: data.organizerId,
      });

      const dataOut = await this.eventRepo.findEventDataById(
        saved.id,
        data.organizerId,
      );

      return ResponseBuilder.success({ event: dataOut }, "Event created");
    } catch (error) {
      this.logger.error("Create community event failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to create event"),
      );
    }
  }

  private validateEvent(
    data: CreateCommunityEventInput,
  ): ReturnType<typeof createBadRequestError> | null {
    if (!data.title.trim()) {
      return createBadRequestError("Event title is required");
    }
    if (
      data.eventType === CommunityEventType.IN_PERSON &&
      !data.location?.trim()
    ) {
      return createBadRequestError(
        "In-person events require a physical location",
        "location",
      );
    }
    if (
      data.eventType === CommunityEventType.ONLINE &&
      !data.meetLink?.trim()
    ) {
      return createBadRequestError(
        "Online events require a video call link",
        "meetLink",
      );
    }
    if (
      data.endsAt &&
      new Date(data.endsAt).getTime() <= new Date(data.startsAt).getTime()
    ) {
      return createBadRequestError(
        "Event end time must be after the start time",
        "endsAt",
      );
    }
    if (data.maxAttendees != null && data.maxAttendees < 1) {
      return createBadRequestError(
        "Max attendees must be at least 1",
        "maxAttendees",
      );
    }
    return null;
  }
}
