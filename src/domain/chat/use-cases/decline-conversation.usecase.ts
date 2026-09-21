import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ConversationStatus } from "@/common";
import { ConversationRepository } from "@/infrastructure/database/chat/conversation.repository";
import { ConversationParticipantRepository } from "@/infrastructure/database/chat/conversation-participant.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createPermissionDeniedError,
  createBadRequestError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ConversationData } from "../interface/chat.interface";
import { ChatPolicy } from "../policies/chat-policy";

@Injectable()
export class DeclineConversationUseCase {
  private readonly logger = new StructuredLogger(
    DeclineConversationUseCase.name,
  );

  constructor(
    private readonly conversationRepo: ConversationRepository,
    private readonly participantRepo: ConversationParticipantRepository,
    private readonly policy: ChatPolicy,
  ) {}

  async execute(data: {
    conversationId: string;
    userId: string;
  }): Promise<IApiResponse<ConversationData>> {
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

      if (conversation.created_by === data.userId) {
        return ResponseBuilder.error(
          createBadRequestError(
            "You cannot decline your own conversation request",
          ),
        );
      }

      if (conversation.status === ConversationStatus.DECLINED) {
        return ResponseBuilder.success(
          await this.buildData(data.conversationId),
          "Conversation already declined",
        );
      }

      if (conversation.status !== ConversationStatus.PENDING) {
        return ResponseBuilder.error(
          createBadRequestError(
            "This conversation request is no longer pending",
          ),
        );
      }

      await this.conversationRepo.updateStatus(
        data.conversationId,
        ConversationStatus.DECLINED,
      );

      return ResponseBuilder.success(
        await this.buildData(data.conversationId),
        "Conversation request declined",
      );
    } catch (error) {
      this.logger.error("Decline conversation failed", error);
      return ResponseBuilder.internalError(
        "Failed to decline conversation request",
      );
    }
  }

  private async buildData(conversationId: string): Promise<ConversationData> {
    const conversation =
      await this.conversationRepo.findByIdDomain(conversationId);
    const participants =
      await this.participantRepo.findByConversation(conversationId);
    return this.policy.conversationData(
      conversation,
      participants.map(p => p.user_id),
    );
  }
}
