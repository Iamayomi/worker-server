import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ConversationRepository } from "@/infrastructure/database/chat/conversation.repository";
import { ConversationParticipantRepository } from "@/infrastructure/database/chat/conversation-participant.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ConversationData } from "../interface/chat.interface";
import { ChatViewService } from "../chat-view.service";

@Injectable()
export class GetConversationUseCase {
  private readonly logger = new StructuredLogger(GetConversationUseCase.name);

  constructor(
    private readonly conversationRepo: ConversationRepository,
    private readonly participantRepo: ConversationParticipantRepository,
    private readonly viewService: ChatViewService,
  ) {}

  async execute(data: {
    id: string;
    userId: string;
  }): Promise<IApiResponse<ConversationData>> {
    try {
      const conversation = await this.conversationRepo.findByIdDomain(data.id);
      if (!conversation) {
        return ResponseBuilder.error(createNotFoundError("Conversation", "id"));
      }

      const isParticipant =
        await this.participantRepo.findByConversationAndUser(
          data.id,
          data.userId,
        );
      if (!isParticipant) {
        return ResponseBuilder.error(
          createPermissionDeniedError("This conversation"),
        );
      }

      const participants = await this.participantRepo.findByConversation(
        data.id,
      );

      return ResponseBuilder.success(
        await this.viewService.conversationData(
          conversation,
          participants.map(p => p.user_id),
        ),
      );
    } catch (error) {
      this.logger.error("Get conversation failed", error);
      return ResponseBuilder.internalError("Failed to get conversation");
    }
  }
}
