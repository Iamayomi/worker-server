import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ConversationRepository } from "@/infrastructure/database/chat/conversation.repository";
import { ConversationParticipantRepository } from "@/infrastructure/database/chat/conversation-participant.repository";
import { ChatGateway } from "@/infrastructure/chat/chat.gateway";
import {
  ResponseBuilder,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class MarkConversationReadUseCase {
  private readonly logger = new StructuredLogger(
    MarkConversationReadUseCase.name,
  );

  constructor(
    private readonly conversationRepo: ConversationRepository,
    private readonly participantRepo: ConversationParticipantRepository,
    private readonly chatGateway: ChatGateway,
  ) {}

  async execute(data: {
    conversationId: string;
    userId: string;
  }): Promise<IApiResponse<{ success: boolean }>> {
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

      const readAt = new Date();
      await this.participantRepo.updateLastRead(
        data.conversationId,
        data.userId,
        readAt,
      );

      this.chatGateway.emitToConversation(data.conversationId, "chat.read", {
        conversationId: data.conversationId,
        userId: data.userId,
        readAt: readAt.toISOString(),
      });

      return ResponseBuilder.success(
        { success: true },
        "Conversation marked as read",
      );
    } catch (error) {
      this.logger.error("Mark conversation read failed", error);
      return ResponseBuilder.internalError(
        "Failed to mark conversation as read",
      );
    }
  }
}
