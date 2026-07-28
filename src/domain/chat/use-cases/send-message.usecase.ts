import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import {
  ConversationRepository,
  MessageRepository,
} from "@/infrastructure/database/chat/chat.repository";
import {
  createInternalError,
  createRequiredError,
  ResponseBuilder,
} from "@/common/responses";
import { SendMessageDto } from "@/presentation/gateways/dto/chat.dto";
import {
  MESSAGE_REPOSITORY,
  CONVERSATION_REPOSITORY,
} from "@/infrastructure/database/database.module";
import { ChatEventPublisher } from "@/infrastructure/events/publishers/chat.publisher";
import { IApiResponse } from "@/common/interface/response.interface";
import { SendMessageData } from "../interface/chat.interface";

@Injectable()
export class SendMessageUseCase {
  private readonly logger = new StructuredLogger(SendMessageUseCase.name);

  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepo: MessageRepository,
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepo: ConversationRepository,
    private readonly chatPublisher: ChatEventPublisher,
  ) {}

  async execute(
    payload: SendMessageDto & { senderId: string },
  ): Promise<IApiResponse<SendMessageData>> {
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

      const isParticipant = await this.conversationRepo.isParticipant(
        payload.conversationId,
        payload.senderId,
      );
      if (!isParticipant) {
        return ResponseBuilder.error(
          createInternalError("Not a participant of this conversation"),
        );
      }

      // Sanitize content: strip HTML tags and limit length
      const sanitizedContent = payload.content
        .replace(/<[^>]*>/g, "")
        .trim()
        .slice(0, 5000);

      if (!sanitizedContent) {
        return ResponseBuilder.error(
          createRequiredError("content must not be empty after sanitization"),
        );
      }

      const message = await this.messageRepo.createMessage(
        payload.conversationId,
        payload.senderId,
        sanitizedContent,
      );
      await this.chatPublisher.messageSent(
        message.id,
        payload.conversationId,
        payload.senderId,
        sanitizedContent,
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
      this.logger.error("Error processing send message", error);
      return ResponseBuilder.error(
        createInternalError("Failed to send message"),
      );
    }
  }
}
