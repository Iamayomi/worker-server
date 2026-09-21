import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { GetGmailStatusUseCase } from "./use-cases/get-gmail-status.usecase";
import { ConnectGoogleGmailUseCase } from "./use-cases/connect-google-gmail.usecase";
import { CallbackGoogleGmailUseCase } from "./use-cases/callback-google-gmail.usecase";
import { DisconnectGoogleGmailUseCase } from "./use-cases/disconnect-google-gmail.usecase";
import { ListGmailMessagesUseCase } from "./use-cases/list-gmail-messages.usecase";
import { GetGmailMessageUseCase } from "./use-cases/get-gmail-message.usecase";
import { ListGmailLabelsUseCase } from "./use-cases/list-gmail-labels.usecase";
import { GetGmailThreadUseCase } from "./use-cases/get-gmail-thread.usecase";
import { SendGmailMessageUseCase } from "./use-cases/send-gmail-message.usecase";
import { ModifyGmailMessageUseCase } from "./use-cases/modify-gmail-message.usecase";
import { GetGmailAttachmentUseCase } from "./use-cases/get-gmail-attachment.usecase";

const useCases = [
  GetGmailStatusUseCase,
  ConnectGoogleGmailUseCase,
  CallbackGoogleGmailUseCase,
  DisconnectGoogleGmailUseCase,
  ListGmailMessagesUseCase,
  GetGmailMessageUseCase,
  ListGmailLabelsUseCase,
  GetGmailThreadUseCase,
  SendGmailMessageUseCase,
  ModifyGmailMessageUseCase,
  GetGmailAttachmentUseCase,
];

@Module({
  imports: [InfrastructureModule, SubscriptionModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class GmailModule {}
