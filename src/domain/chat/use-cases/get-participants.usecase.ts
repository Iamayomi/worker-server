import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { IConversationRepository } from "../interface/chat.repository.interface";
import { ResponseBuilder, createInternalError } from "@/common/responses";
import { CONVERSATION_REPOSITORY } from "@/infrastructure/database/database.module";

@Injectable()
export class GetParticipantsUseCase {
  private readonly logger = new StructuredLogger(GetParticipantsUseCase.name);

  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepo: IConversationRepository,
  ) {}

  async execute(conversationId: string, userId: string) {
    try {
      this.logger.info("Getting conversation participants", {
        conversationId,
        userId,
      });

      const isParticipant = await this.conversationRepo.isParticipant(
        conversationId,
        userId,
      );
      if (!isParticipant) {
        return ResponseBuilder.error(
          createInternalError("Not a participant of this conversation"),
        );
      }

      const participants =
        await this.conversationRepo.getParticipants(conversationId);
      const other = participants.find(p => p.userId !== userId);

      return ResponseBuilder.success({
        participants,
        otherUserId: other?.userId || null,
      });
    } catch (error) {
      this.logger.error(
        "Failed to get participants",
        error instanceof Error ? error : new Error(String(error)),
      );
      return ResponseBuilder.internalError("Failed to get participants");
    }
  }
}
