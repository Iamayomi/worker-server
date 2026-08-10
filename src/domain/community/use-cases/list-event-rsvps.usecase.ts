import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityEventRepository } from "@/infrastructure/database/community/community-event.repository";
import { EventRsvpRepository } from "@/infrastructure/database/community/event-rsvp.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { EventRsvpStatus, CommunityMemberStatus, UserRole } from "@/common";
import { ListRsvpsData } from "../interface/community.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

export interface ListEventRsvpsInput {
  eventId: string;
  page: number;
  limit: number;
  response?: EventRsvpStatus;
  viewerId?: string;
  roles?: string[];
}

@Injectable()
export class ListEventRsvpsUseCase {
  private readonly logger = new StructuredLogger(ListEventRsvpsUseCase.name);

  constructor(
    private readonly memberRepo: CommunityMemberRepository,
    private readonly eventRepo: CommunityEventRepository,
    private readonly rsvpRepo: EventRsvpRepository,
  ) {}

  async execute(
    data: ListEventRsvpsInput,
  ): Promise<IApiResponse<ListRsvpsData>> {
    try {
      const event = await this.eventRepo.findByIdDomain(data.eventId);
      if (!event) {
        return ResponseBuilder.error(createNotFoundError("Event", "id"));
      }

      const isStaff =
        data.roles?.includes(UserRole.SUPER_ADMIN) ||
        data.roles?.includes(UserRole.ADMIN) ||
        false;
      const isOrganizer = event.organizer_id === data.viewerId;

      if (!isStaff && !isOrganizer && data.viewerId) {
        const membership = await this.memberRepo.findByCommunityAndUser(
          event.community_id,
          data.viewerId,
        );
        if (membership?.status !== CommunityMemberStatus.ACTIVE) {
          return ResponseBuilder.error(
            createPermissionDeniedError(
              "Only members of this community can view RSVPs",
            ),
          );
        }
      }

      const { rsvps, total } = await this.rsvpRepo.listByEvent(
        data.eventId,
        data.page,
        data.limit,
        data.response,
      );

      return ResponseBuilder.success({
        rsvps,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("List event RSVPs failed", error);
      return ResponseBuilder.error(createInternalError("Failed to list RSVPs"));
    }
  }
}
