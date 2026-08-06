import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { ChatGatewayModule } from "@/infrastructure/chat/chat-gateway.module";
import {
  ConversationEntity,
  ConversationParticipantEntity,
  MessageEntity,
  ConversationRepository,
  ConversationParticipantRepository,
  MessageRepository,
} from "@/infrastructure/database/chat";
import { ChatViewService } from "./chat-view.service";
import { CreateConversationUseCase } from "./use-cases/create-conversation.usecase";
import { ListConversationsUseCase } from "./use-cases/list-conversations.usecase";
import { GetConversationUseCase } from "./use-cases/get-conversation.usecase";
import { ListMessagesUseCase } from "./use-cases/list-messages.usecase";
import { SendMessageUseCase } from "./use-cases/send-message.usecase";
import { MarkConversationReadUseCase } from "./use-cases/mark-conversation-read.usecase";
import { GetUnreadCountUseCase } from "./use-cases/get-unread-count.usecase";
import { SearchPeopleUseCase } from "./use-cases/search-people.usecase";

@Module({
  imports: [
    InfrastructureModule,
    ChatGatewayModule,
    TypeOrmModule.forFeature([
      ConversationEntity,
      ConversationParticipantEntity,
      MessageEntity,
    ]),
  ],
  providers: [
    ConversationRepository,
    ConversationParticipantRepository,
    MessageRepository,
    ChatViewService,
    CreateConversationUseCase,
    ListConversationsUseCase,
    GetConversationUseCase,
    ListMessagesUseCase,
    SendMessageUseCase,
    MarkConversationReadUseCase,
    GetUnreadCountUseCase,
    SearchPeopleUseCase,
  ],
  exports: [
    ConversationRepository,
    ConversationParticipantRepository,
    MessageRepository,
    ChatViewService,
    CreateConversationUseCase,
    ListConversationsUseCase,
    GetConversationUseCase,
    ListMessagesUseCase,
    SendMessageUseCase,
    MarkConversationReadUseCase,
    GetUnreadCountUseCase,
    SearchPeopleUseCase,
  ],
})
export class ChatModule {}
