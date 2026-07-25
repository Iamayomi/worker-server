import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EventName } from "@/common/enums/event.enum";
import {
  ChatConversationCreatedEvent,
  ChatMessageSentEvent,
  ChatMessagesReadEvent,
} from "../event.interface";

@Injectable()
export class ChatSubscriber {
  private readonly logger = new StructuredLogger(ChatSubscriber.name);

  @OnEvent(EventName.CHAT_CONVERSATION_CREATED)
  async handleConversationCreated(event: ChatConversationCreatedEvent) {
    this.logger.info("Handling chat.conversation.created", {
      conversation_id: event.conversationId,
      user_id_1: event.userId1,
      user_id_2: event.userId2,
    });
  }

  @OnEvent(EventName.CHAT_MESSAGE_SENT)
  async handleMessageSent(event: ChatMessageSentEvent) {
    this.logger.info("Handling chat.message.sent", {
      message_id: event.messageId,
      conversation_id: event.conversationId,
      sender_id: event.senderId,
    });
  }

  @OnEvent(EventName.CHAT_MESSAGES_READ)
  async handleMessagesRead(event: ChatMessagesReadEvent) {
    this.logger.info("Handling chat.messages.read", {
      conversation_id: event.conversationId,
      user_id: event.userId,
      count: event.count,
    });
  }
}
