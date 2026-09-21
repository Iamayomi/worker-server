import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ConversationStatus } from "@/common";
import { ConversationRepository } from "@/infrastructure/database/chat/conversation.repository";
import { ConversationParticipantRepository } from "@/infrastructure/database/chat/conversation-participant.repository";
import { MessageRepository } from "@/infrastructure/database/chat/message.repository";
import { UserBlockRepository } from "@/infrastructure/database/safety/user-block.repository";
import { NotificationHandler } from "@/infrastructure/events/handlers/notification.handler";
import { NotificationCategory } from "@/common";
import { ChatGateway } from "@/infrastructure/chat/chat.gateway";
import { ScanMessageUseCase } from "@/domain/safety/use-cases/scan-message.usecase";
import {
  ResponseBuilder,
  createNotFoundError,
  createPermissionDeniedError,
  createBadRequestError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Message } from "../entities/message.entity";
import { MessageData } from "../interface/chat.interface";

@Injectable()
export class SendMessageUseCase {
  private readonly logger = new StructuredLogger(SendMessageUseCase.name);

  constructor(
    private readonly conversationRepo: ConversationRepository,
    private readonly participantRepo: ConversationParticipantRepository,
    private readonly messageRepo: MessageRepository,
    private readonly blockRepo: UserBlockRepository,
    private readonly notificationHandler: NotificationHandler,
    private readonly chatGateway: ChatGateway,
    private readonly scanMessageUseCase: ScanMessageUseCase,
  ) {}

  async execute(data: {
    conversationId: string;
    userId: string;
    body?: string;
    attachmentUrl?: string;
    attachmentName?: string;
    attachmentSize?: number;
    attachmentType?: string;
  }): Promise<IApiResponse<MessageData>> {
    try {
      const body = data.body?.trim() ?? "";
      const attachmentUrl = data.attachmentUrl?.trim() || undefined;
      const attachmentName = data.attachmentName?.trim() || undefined;
      const attachmentType = data.attachmentType?.trim() || undefined;
      const attachmentSize = data.attachmentSize;

      if (!body && !attachmentUrl) {
        return ResponseBuilder.error(
          createBadRequestError("Message body or an attachment is required"),
        );
      }

      const conversation = await this.conversationRepo.findByIdDomain(
        data.conversationId,
      );
      if (!conversation) {
        return ResponseBuilder.error(createNotFoundError("Conversation", "id"));
      }

      const isParticipant =
        await this.participantRepo.findByConversationAndUser(
          data.conversationId,
          data.userId,
        );
      if (!isParticipant) {
        return ResponseBuilder.error(
          createPermissionDeniedError("This conversation"),
        );
      }

      if (conversation.status !== ConversationStatus.ACCEPTED) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            conversation.status === ConversationStatus.PENDING
              ? "This conversation request has not been accepted yet"
              : "This conversation request was declined",
          ),
        );
      }

      const participants = await this.participantRepo.findByConversation(
        data.conversationId,
      );
      const otherUserIds = participants
        .map(p => p.user_id)
        .filter(id => id !== data.userId);
      const blockedAny = await this.blockRepo.existsBlockBetweenAny(
        data.userId,
        otherUserIds,
      );
      if (blockedAny) {
        return ResponseBuilder.error(
          createPermissionDeniedError("You cannot message this user"),
        );
      }

      const message = await this.messageRepo.createFromDomain(
        Message.create({
          conversation_id: data.conversationId,
          sender_id: data.userId,
          body,
          attachment_url: attachmentUrl,
          attachment_name: attachmentName,
          attachment_size: attachmentSize ?? null,
          attachment_type: attachmentType,
        }),
      );

      const messageData = await this.messageRepo.findByIdWithSender(message.id);
      if (!messageData) {
        return ResponseBuilder.internalError("Failed to send message");
      }

      await this.scanMessageUseCase.execute({
        messageId: message.id,
        senderId: data.userId,
        senderEmail: messageData.senderEmail ?? "",
        body,
        conversationId: data.conversationId,
      });

      const preview = attachmentUrl
        ? `📎 ${attachmentName || "Attachment"}`
        : body;

      await this.conversationRepo.updateLastMessage(
        data.conversationId,
        preview,
        message.created_at,
      );
      await this.participantRepo.updateLastRead(
        data.conversationId,
        data.userId,
        message.created_at,
      );

      await this.notifyRecipients(
        data.conversationId,
        data.userId,
        messageData,
      );

      this.chatGateway.emitToConversation(data.conversationId, "chat.message", {
        ...messageData,
        _touchConversation: true,
      });

      return ResponseBuilder.success(messageData, "Message sent");
    } catch (error) {
      this.logger.error("Send message failed", error);
      return ResponseBuilder.internalError("Failed to send message");
    }
  }

  private async notifyRecipients(
    conversationId: string,
    senderId: string,
    message: MessageData,
  ): Promise<void> {
    try {
      const participants =
        await this.participantRepo.findByConversation(conversationId);
      const recipients = participants.filter(p => p.user_id !== senderId);

      for (const recipient of recipients) {
        this.chatGateway.emitToUser(recipient.user_id, "chat.message", message);

        await this.notificationHandler.createInAppNotification({
          userId: recipient.user_id,
          category: NotificationCategory.CHAT,
          title: "New message",
          message: `${message.senderName || "Someone"}: ${message.attachmentUrl ? `📎 ${message.attachmentName || "Attachment"}` : message.body}`,
          metadata: { conversationId },
        });
      }
    } catch (error) {
      this.logger.error("Failed to notify message recipients", error);
    }
  }
}
