import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "../../../common/logging/structured-logger";
import { ConversationRepository } from "@/infrastructure/database/chat/chat.repository";
import {
  createInternalError,
  createRequiredError,
  ResponseBuilder,
} from "@/common/responses";
import { GetConversationsDto } from "@/presentation/gateways/dto/chat.dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { GetConversationsData } from "../interface/chat.interface";

/**
 * GetConversationsUseCase
 * Lists all conversations for the authenticated user
 */
@Injectable()
export class GetConversationsUseCase {
  private readonly logger = new StructuredLogger(GetConversationsUseCase.name);

  constructor(private readonly conversationRepo: ConversationRepository) {}

  async execute(
    payload: GetConversationsDto,
  ): Promise<IApiResponse<GetConversationsData>> {
    try {
      this.logger.info("Processing get conversations", {
        userId: payload.userId,
      });

      if (!payload.userId) {
        return ResponseBuilder.error(createRequiredError("userId"));
      }

      const conversations = await this.conversationRepo.getConversationsForUser(
        payload.userId,
      );
      this.logger.info("Conversations retrieved successfully", {
        userId: payload.userId,
        count: conversations.length,
      });

      return ResponseBuilder.success(
        { conversations },
        "Conversations retrieved successfully",
        200,
      );
    } catch (error) {
      this.logger.error("Error processing get conversations", error);
      return ResponseBuilder.error(
        createInternalError("Failed to get conversations"),
      );
    }
  }
}
