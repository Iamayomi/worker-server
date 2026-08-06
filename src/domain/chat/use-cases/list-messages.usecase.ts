import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ConversationRepository } from "@/infrastructure/database/chat/conversation.repository";
import { ConversationParticipantRepository } from "@/infrastructure/database/chat/conversation-participant.repository";
import { MessageRepository } from "@/infrastructure/database/chat/message.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ConversationMessagesData } from "../interface/chat.interface";

@Injectable()
export class ListMessagesUseCase {
  private readonly logger = new StructuredLogger(ListMessagesUseCase.name);

  constructor(
    private readonly conversationRepo: ConversationRepository,
    private readonly participantRepo: ConversationParticipantRepository,
    private readonly messageRepo: MessageRepository,
  ) {}

  async execute(data: {
    conversationId: string;
    userId: string;
    beforeId?: string;
    limit?: number;
  }): Promise<IApiResponse<ConversationMessagesData>> {
    try {
      const conversation = await this.conversationRepo.findByIdDomain(
        data.conversationId,
      );
      if (!conversation) {
        return ResponseBuilder.error(createNotFoundError("Conversation", "id"));
      }

      const isParticipant =
        await this.participantRepo.findByConversationAndUser(
          data.conversationId,
          data.userId,
        );
      if (!isParticipant) {
        return ResponseBuilder.error(
          createPermissionDeniedError("This conversation"),
        );
      }

      const result = await this.messageRepo.listByConversation(
        data.conversationId,
        {
          beforeId: data.beforeId,
          limit: data.limit ?? 50,
        },
      );

      return ResponseBuilder.success(result);
    } catch (error) {
      this.logger.error("List messages failed", error);
      return ResponseBuilder.internalError("Failed to list messages");
    }
  }
}
