import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IMessageRepository } from "../interface/chat.repository.interface";
import {
  createInternalError,
  createRequiredError,
  ResponseBuilder,
} from "@/common/responses";
import { MarkAsReadDto } from "@/presentation/gateways/dto/chat.dto";
import { MESSAGE_REPOSITORY } from "@/infrastructure/database/database.module";
import { IEventBus, EVENT_BUS } from "@/common";
import { ChatMessagesReadEvent } from "@/infrastructure/events/event.interface";

export type MarkAsReadResponse = any;

@Injectable()
export class MarkAsReadUseCase {
  private readonly logger = new StructuredLogger(MarkAsReadUseCase.name);

  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepo: IMessageRepository,
    @Inject(EVENT_BUS)
    private readonly eventBus: IEventBus,
  ) {}

  async execute(payload: MarkAsReadDto): Promise<MarkAsReadResponse> {
    try {
      this.logger.info("Processing mark as read", {
        conversationId: payload.conversationId,
        userId: payload.userId,
      });

      if (!payload.conversationId || !payload.userId) {
        return ResponseBuilder.error(
          createRequiredError("conversationId and userId"),
        );
      }

      const count = await this.messageRepo.markAsRead(
        payload.conversationId,
        payload.userId,
      );

      // Emit event
      await this.eventBus.publish(
        new ChatMessagesReadEvent(
          payload.conversationId,
          payload.userId,
          count,
        ),
      );

      this.logger.info("Messages marked as read", {
        conversationId: payload.conversationId,
        userId: payload.userId,
        count,
      });

      return ResponseBuilder.success({ count }, "Messages marked as read", 200);
    } catch (error) {
      this.logger.error("Error processing mark as read", error instanceof Error ? error : new Error(String(error)));

      return ResponseBuilder.error(
        createInternalError("Failed to mark messages as read"),
      );
    }
  }
}
