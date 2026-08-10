import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityEventRepository } from "@/infrastructure/database/community/community-event.repository";
import { EventRsvpRepository } from "@/infrastructure/database/community/event-rsvp.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  CommunityEventStatus,
  EventRsvpStatus,
  CommunityMemberStatus,
} from "@/common";
import { EventRsvp } from "../entities/event-rsvp.entity";
import { EventRsvpData } from "../interface/community.interface";

export interface RsvpToEventInput {
  eventId: string;
  userId: string;
  response: EventRsvpStatus;
}

@Injectable()
export class RsvpToEventUseCase {
  private readonly logger = new StructuredLogger(RsvpToEventUseCase.name);

  constructor(
    private readonly memberRepo: CommunityMemberRepository,
    private readonly eventRepo: CommunityEventRepository,
    private readonly rsvpRepo: EventRsvpRepository,
  ) {}

  async execute(
    data: RsvpToEventInput,
  ): Promise<IApiResponse<{ rsvp: EventRsvpData }>> {
    try {
      const event = await this.eventRepo.findByIdDomain(data.eventId);
      if (!event) {
        return ResponseBuilder.error(createNotFoundError("Event", "id"));
      }

      if (event.status !== CommunityEventStatus.PUBLISHED) {
        return ResponseBuilder.error(
          createBadRequestError("This event is not open for RSVP"),
        );
      }

      if (event.starts_at.getTime() <= Date.now()) {
        return ResponseBuilder.error(
          createBadRequestError("This event has already started"),
        );
      }

      const membership = await this.memberRepo.findByCommunityAndUser(
        event.community_id,
        data.userId,
      );
      if (membership?.status === CommunityMemberStatus.BANNED) {
        return ResponseBuilder.error(
          createPermissionDeniedError("You are banned from this community"),
        );
      }
      if (membership?.status !== CommunityMemberStatus.ACTIVE) {
        return ResponseBuilder.error(
          createPermissionDeniedError("Join this community to RSVP to events"),
        );
      }

      const existing = await this.rsvpRepo.findByEventAndUser(
        data.eventId,
        data.userId,
      );
      const prevResponse = existing?.response;

      if (
        data.response === EventRsvpStatus.GOING &&
        prevResponse !== EventRsvpStatus.GOING &&
        event.max_attendees != null &&
        event.going_count >= event.max_attendees
      ) {
        return ResponseBuilder.error(
          createBadRequestError("This event has reached its maximum capacity"),
        );
      }

      let saved: EventRsvp;
      if (existing) {
        saved = await this.rsvpRepo.saveDomain(
          existing.update({ response: data.response }),
        );
      } else {
        saved = await this.rsvpRepo.createFromDomain(
          EventRsvp.create({
            event_id: data.eventId,
            user_id: data.userId,
            response: data.response,
          }),
        );
      }

      const updatedEvent = event.updateRsvpCounts(prevResponse, data.response);
      await this.eventRepo.saveDomain(updatedEvent);

      this.logger.info("Event RSVP recorded", {
        eventId: data.eventId,
        userId: data.userId,
        response: data.response,
      });

      return ResponseBuilder.success({ rsvp: saved.toData() }, "RSVP updated");
    } catch (error) {
      this.logger.error("RSVP to event failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to update RSVP"),
      );
    }
  }
}
