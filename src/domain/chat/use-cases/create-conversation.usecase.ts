import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ConversationRepository } from "@/infrastructure/database/chat/chat.repository";
import {
  createInternalError,
  createRequiredError,
  ResponseBuilder,
} from "@/common/responses";
import { CreateConversationDto } from "@/presentation/gateways/dto/chat.dto";
import { CONVERSATION_REPOSITORY } from "@/infrastructure/database/database.module";
import { IEventBus, EVENT_BUS } from "@/common";
import { ChatConversationCreatedEvent } from "@/infrastructure/events/event.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { CreateConversationData } from "../interface/chat.interface";

@Injectable()
export class CreateConversationUseCase {
  private readonly logger = new StructuredLogger(
    CreateConversationUseCase.name,
  );

  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepo: ConversationRepository,
    @Inject(EVENT_BUS)
    private readonly eventBus: IEventBus,
  ) {}

  async execute(
    payload: CreateConversationDto,
  ): Promise<IApiResponse<CreateConversationData>> {
    try {
      this.logger.info("Processing create conversation", {
        userId1: payload.userId1,
        userId2: payload.userId2,
      });

      if (!payload.userId1 || !payload.userId2) {
        return ResponseBuilder.error(
          createRequiredError("userId1 and userId2"),
        );
      }

      if (payload.userId1 === payload.userId2) {
        return ResponseBuilder.error(
          createInternalError("Cannot create conversation with yourself"),
        );
      }

      const conversation = await this.conversationRepo.getOrCreateBetweenUsers(
        payload.userId1,
        payload.userId2,
      );
      // Emit event
      await this.eventBus.publish(
        new ChatConversationCreatedEvent(
          conversation.id,
          payload.userId1,
          payload.userId2,
        ),
      );
      this.logger.info("Conversation created successfully", {
        conversationId: conversation.id,
      });

      return ResponseBuilder.success(
        { conversation: conversation.toJSON() },
        "Conversation created successfully",
        201,
      );
    } catch (error) {
      this.logger.error("Error creating conversation", error);
      return ResponseBuilder.error(
        createInternalError("Failed to create conversation"),
      );
    }
  }
}
