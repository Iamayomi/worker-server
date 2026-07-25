import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "../../../common/logging/structured-logger";
import { IConversationRepository } from "../interface/chat.repository.interface";
import {
  createInternalError,
  createRequiredError,
  ResponseBuilder,
} from "@/common/responses";
import { GetConversationsDto } from "@/presentation/gateways/dto/chat.dto";
import { CONVERSATION_REPOSITORY } from "@/infrastructure/database/database.module";

export type GetConversationsResponse = any;

@Injectable()
export class GetConversationsUseCase {
  private readonly logger = new StructuredLogger(GetConversationsUseCase.name);

  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepo: IConversationRepository,
  ) {}

  async execute(
    payload: GetConversationsDto,
  ): Promise<GetConversationsResponse> {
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
        { conversations: conversations.map(c => c.toJSON()) },
        "Conversations retrieved successfully",
        200,
      );
    } catch (error) {
      this.logger.error("Error processing get conversations", error instanceof Error ? error : new Error(String(error)));

      return ResponseBuilder.error(
        createInternalError("Failed to get conversations"),
      );
    }
  }
}
