import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "../../../common/logging/structured-logger";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { MessageRepository } from "@/infrastructure/database/chat/chat.repository";
import {
  createInternalError,
  createRequiredError,
  ResponseBuilder,
} from "@/common/responses";
import { GetMessagesDto } from "@/presentation/gateways/dto/chat.dto";
import { IApiResponse } from "@/common/interface/response.interface";
import { GetMessagesData } from "../interface/chat.interface";

/**
 * GetMessagesUseCase
 * Retrieves a single message by ID within a conversation
 */
@Injectable()
export class GetMessagesUseCase {
  private readonly logger = new StructuredLogger(GetMessagesUseCase.name);

  constructor(private readonly messageRepo: MessageRepository) {}

  async execute(
    payload: GetMessagesDto,
  ): Promise<IApiResponse<GetMessagesData>> {
    try {
      this.logger.info("Processing get messages", {
        conversationId: payload.conversationId,
      });

      if (!payload.conversationId) {
        return ResponseBuilder.error(createRequiredError("conversationId"));
      }

      const page = payload.page ?? 1;
      const limit = payload.limit ?? 50;

      const { messages, total } = await this.messageRepo.getMessages(
        payload.conversationId,
        page,
        limit,
      );
      this.logger.info("Messages retrieved successfully", {
        conversationId: payload.conversationId,
        count: messages.length,
        total,
      });

      return ResponseBuilder.success(
        {
          messages,
          pagination: buildPaginationMeta(total, page, limit),
        },
        "Messages retrieved successfully",
        200,
      );
    } catch (error) {
      this.logger.error("Error processing get messages", error);
      return ResponseBuilder.error(
        createInternalError("Failed to get messages"),
      );
    }
  }
}
