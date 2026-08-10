import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityEventRepository } from "@/infrastructure/database/community/community-event.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CommunityEventStatus } from "@/common";

export interface AdminCancelEventInput {
  eventId: string;
}

@Injectable()
export class AdminCancelEventUseCase {
  private readonly logger = new StructuredLogger(AdminCancelEventUseCase.name);

  constructor(private readonly eventRepo: CommunityEventRepository) {}

  async execute(
    data: AdminCancelEventInput,
  ): Promise<IApiResponse<{ message: string }>> {
    try {
      const event = await this.eventRepo.findByIdDomain(data.eventId);
      if (!event) {
        return ResponseBuilder.error(createNotFoundError("Event", "id"));
      }

      await this.eventRepo.setStatus(
        data.eventId,
        CommunityEventStatus.CANCELLED,
      );

      this.logger.info("Event cancelled by admin", { eventId: data.eventId });

      return ResponseBuilder.success(
        { message: "Event cancelled" },
        "Event cancelled",
      );
    } catch (error) {
      this.logger.error("Admin cancel event failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to cancel event"),
      );
    }
  }
}
