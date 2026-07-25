import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IMessageRepository } from "../interface/chat.repository.interface";
import {
  createInternalError,
  createRequiredError,
  ResponseBuilder,
} from "@/common/responses";
import { SendMessageDto } from "@/presentation/gateways/dto/chat.dto";
import { MESSAGE_REPOSITORY } from "@/infrastructure/database/database.module";
import { IEventBus, EVENT_BUS } from "@/common";
import { ChatMessageSentEvent } from "@/infrastructure/events/event.interface";

export type SendMessageResponse = any;

@Injectable()
export class SendMessageUseCase {
  private readonly logger = new StructuredLogger(SendMessageUseCase.name);

  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepo: IMessageRepository,
    @Inject(EVENT_BUS)
    private readonly eventBus: IEventBus,
  ) {}

  async execute(payload: SendMessageDto): Promise<SendMessageResponse> {
    try {
      this.logger.info("Processing send message", {
        conversationId: payload.conversationId,
        senderId: payload.senderId,
      });

      if (!payload.conversationId || !payload.senderId || !payload.content) {
        return ResponseBuilder.error(
          createRequiredError("conversationId, senderId, and content"),
        );
      }

      const message = await this.messageRepo.createMessage(
        payload.conversationId,
        payload.senderId,
        payload.content,
      );

      // Emit event
      await this.eventBus.publish(
        new ChatMessageSentEvent(
          message.id!,
          payload.conversationId,
          payload.senderId,
          payload.content,
        ),
      );

      this.logger.info("Message sent successfully", {
        messageId: message.id,
        conversationId: payload.conversationId,
      });

      return ResponseBuilder.success(
        { message: message.toJSON() },
        "Message sent successfully",
        201,
      );
    } catch (error) {
      this.logger.error("Error processing send message", error instanceof Error ? error : new Error(String(error)));

      return ResponseBuilder.error(
        createInternalError("Failed to send message"),
      );
    }
  }
}
