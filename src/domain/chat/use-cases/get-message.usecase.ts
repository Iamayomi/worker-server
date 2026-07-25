import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "../../../common/logging/structured-logger";
import { IMessageRepository } from "../interface/chat.repository.interface";
import {
  createInternalError,
  createRequiredError,
  ResponseBuilder,
} from "@/common/responses";
import { GetMessagesDto } from "@/presentation/gateways/dto/chat.dto";
import { MESSAGE_REPOSITORY } from "@/infrastructure/database/database.module";

export type GetMessagesResponse = any;

@Injectable()
export class GetMessagesUseCase {
  private readonly logger = new StructuredLogger(GetMessagesUseCase.name);

  constructor(
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepo: IMessageRepository,
  ) {}

  async execute(payload: GetMessagesDto): Promise<GetMessagesResponse> {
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
          messages: messages.map(m => m.toJSON()),
          total,
          page,
          limit,
        },
        "Messages retrieved successfully",
        200,
      );
    } catch (error) {
      this.logger.error("Error processing get messages", error instanceof Error ? error : new Error(String(error)));

      return ResponseBuilder.error(
        createInternalError("Failed to get messages"),
      );
    }
  }
}
