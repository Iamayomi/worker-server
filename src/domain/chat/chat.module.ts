import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { ChatGatewayModule } from "@/infrastructure/chat/chat-gateway.module";
import { SafetyModule } from "@/domain/safety/safety.module";
import { ChatPolicy } from "./policies/chat-policy";
import { CreateConversationUseCase } from "./use-cases/create-conversation.usecase";
import { ListConversationsUseCase } from "./use-cases/list-conversations.usecase";
import { GetConversationUseCase } from "./use-cases/get-conversation.usecase";
import { AcceptConversationUseCase } from "./use-cases/accept-conversation.usecase";
import { DeclineConversationUseCase } from "./use-cases/decline-conversation.usecase";
import { ListMessagesUseCase } from "./use-cases/list-messages.usecase";
import { SendMessageUseCase } from "./use-cases/send-message.usecase";
import { MarkConversationReadUseCase } from "./use-cases/mark-conversation-read.usecase";
import { GetUnreadCountUseCase } from "./use-cases/get-unread-count.usecase";
import { SearchPeopleUseCase } from "./use-cases/search-people.usecase";

@Module({
  imports: [
    InfrastructureModule,
    SubscriptionModule,
    ChatGatewayModule,
    SafetyModule,
  ],
  providers: [
    ChatPolicy,
    CreateConversationUseCase,
    ListConversationsUseCase,
    GetConversationUseCase,
    AcceptConversationUseCase,
    DeclineConversationUseCase,
    ListMessagesUseCase,
    SendMessageUseCase,
    MarkConversationReadUseCase,
    GetUnreadCountUseCase,
    SearchPeopleUseCase,
  ],
  exports: [
    ChatPolicy,
    CreateConversationUseCase,
    ListConversationsUseCase,
    GetConversationUseCase,
    AcceptConversationUseCase,
    DeclineConversationUseCase,
    ListMessagesUseCase,
    SendMessageUseCase,
    MarkConversationReadUseCase,
    GetUnreadCountUseCase,
    SearchPeopleUseCase,
  ],
})
export class ChatModule {}
