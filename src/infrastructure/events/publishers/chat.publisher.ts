import { Inject, Injectable } from "@nestjs/common";
import { IEventBus, EVENT_BUS } from "@/common";
import {
  ChatConversationCreatedEvent,
  ChatMessageSentEvent,
  ChatMessagesReadEvent,
} from "../event.interface";

@Injectable()
export class ChatEventPublisher {
  constructor(@Inject(EVENT_BUS) private readonly eventBus: IEventBus) {}

  async conversationCreated(
    conversationId: string,
    userId1: string,
    userId2: string,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new ChatConversationCreatedEvent(
        conversationId,
        userId1,
        userId2,
        correlationId,
      ),
    );
  }

  async messageSent(
    messageId: string,
    conversationId: string,
    senderId: string,
    content: string,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new ChatMessageSentEvent(
        messageId,
        conversationId,
        senderId,
        content,
        correlationId,
      ),
    );
  }

  async messagesRead(
    conversationId: string,
    userId: string,
    count: number,
    correlationId?: string,
  ) {
    await this.eventBus.publish(
      new ChatMessagesReadEvent(conversationId, userId, count, correlationId),
    );
  }
}
