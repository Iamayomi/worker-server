import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ConversationRepository } from "@/infrastructure/database/chat/conversation.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { UnreadCountData } from "../interface/chat.interface";

@Injectable()
export class GetUnreadCountUseCase {
  private readonly logger = new StructuredLogger(GetUnreadCountUseCase.name);

  constructor(private readonly conversationRepo: ConversationRepository) {}

  async execute(data: {
    userId: string;
  }): Promise<IApiResponse<UnreadCountData>> {
    try {
      const total = await this.conversationRepo.getUnreadCountForUser(
        data.userId,
      );
      return ResponseBuilder.success({ total });
    } catch (error) {
      this.logger.error("Get unread count failed", error);
      return ResponseBuilder.internalError("Failed to get unread count");
    }
  }
}
