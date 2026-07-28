import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ConversationRepository } from "@/infrastructure/database/chat/chat.repository";
import { ResponseBuilder, createInternalError } from "@/common/responses";
import { CONVERSATION_REPOSITORY } from "@/infrastructure/database/database.module";
import { IApiResponse } from "@/common/interface/response.interface";
import { GetParticipantsDto } from "@/presentation/gateways/dto/chat.dto";
import { GetParticipantsData } from "../interface/chat.interface";

@Injectable()
export class GetParticipantsUseCase {
  private readonly logger = new StructuredLogger(GetParticipantsUseCase.name);

  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepo: ConversationRepository,
  ) {}

  async execute(data: GetParticipantsDto): Promise<IApiResponse<GetParticipantsData>> {
    try {
      this.logger.info("Getting conversation participants", {
        conversationId: data.conversationId,
        userId: data.userId,
      });

      const isParticipant = await this.conversationRepo.isParticipant(
        data.conversationId,
        data.userId,
      );
      if (!isParticipant) {
        return ResponseBuilder.error(
          createInternalError("Not a participant of this conversation"),
        );
      }

      const participants =
        await this.conversationRepo.getParticipants(data.conversationId);
      const other = participants.find(p => p.userId !== data.userId);

      return ResponseBuilder.success({
        participants,
        otherUserId: other?.userId || null,
      });
    } catch (error) {
      this.logger.error("Failed to get participants", error);
      return ResponseBuilder.internalError("Failed to get participants");
    }
  }
}
