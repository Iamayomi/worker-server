import { Module } from "@nestjs/common";
import { CreateConversationUseCase } from "./use-cases/create-conversation.usecase";
import { GetConversationsUseCase } from "./use-cases/get-conversations.usecase";
import { GetMessagesUseCase } from "./use-cases/get-message.usecase";
import { SendMessageUseCase } from "./use-cases/send-message.usecase";
import { MarkAsReadUseCase } from "./use-cases/mark-as-read.usecase";
import { GetParticipantsUseCase } from "./use-cases/get-participants.usecase";
import { ChatPolicy } from "./policies/chat.policy";

const useCases = [
  CreateConversationUseCase,
  GetConversationsUseCase,
  GetMessagesUseCase,
  SendMessageUseCase,
  MarkAsReadUseCase,
  GetParticipantsUseCase,
];

@Module({
  providers: [...useCases, ChatPolicy],
  exports: [...useCases, ChatPolicy],
})
export class ChatModule {}
