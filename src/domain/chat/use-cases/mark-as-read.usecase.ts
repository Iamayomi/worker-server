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
import { MarkAsReadDto } from "@/presentation/gateways/dto/chat.dto";
import {
  MESSAGE_REPOSITORY,
  CONVERSATION_REPOSITORY,
} from "@/infrastructure/database/database.module";
import { ChatEventPublisher } from "@/infrastructure/events/publishers/chat.publisher";
import { IApiResponse } from "@/common/interface/response.interface";
import { MarkAsReadData } from "../interface/chat.interface";

@Injectable()
export class MarkAsReadUseCase {
  private readonly logger = new StructuredLogger(MarkAsReadUseCase.name);

  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepo: MessageRepository,
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepo: ConversationRepository,
    private readonly chatPublisher: ChatEventPublisher,
  ) {}

  async execute(payload: MarkAsReadDto): Promise<IApiResponse<MarkAsReadData>> {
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

      const isParticipant = await this.conversationRepo.isParticipant(
        payload.conversationId,
        payload.userId,
      );
      if (!isParticipant) {
        return ResponseBuilder.error(
          createInternalError("Not a participant of this conversation"),
        );
      }

      const count = await this.messageRepo.markAsRead(
        payload.conversationId,
        payload.userId,
      );
      await this.chatPublisher.messagesRead(
        payload.conversationId,
        payload.userId,
        count,
      );
      this.logger.info("Messages marked as read", {
        conversationId: payload.conversationId,
        userId: payload.userId,
        count,
      });

      return ResponseBuilder.success({ count }, "Messages marked as read", 200);
    } catch (error) {
      this.logger.error("Error processing mark as read", error);
      return ResponseBuilder.error(
        createInternalError("Failed to mark messages as read"),
      );
    }
  }
}
