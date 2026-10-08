import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { GetOutlookStatusUseCase } from "./use-cases/get-outlook-status.usecase";
import { ConnectOutlookUseCase } from "./use-cases/connect-outlook.usecase";
import { DisconnectOutlookUseCase } from "./use-cases/disconnect-outlook.usecase";
import { CallbackOutlookUseCase } from "./use-cases/callback-outlook.usecase";
import { ListOutlookMessagesUseCase } from "./use-cases/list-outlook-messages.usecase";
import { GetOutlookMessageUseCase } from "./use-cases/get-outlook-message.usecase";
import { GetOutlookThreadUseCase } from "./use-cases/get-outlook-thread.usecase";
import { ListOutlookFoldersUseCase } from "./use-cases/list-outlook-folders.usecase";
import { SendOutlookMessageUseCase } from "./use-cases/send-outlook-message.usecase";
import { GetOutlookAttachmentUseCase } from "./use-cases/get-outlook-attachment.usecase";

const useCases = [
  GetOutlookStatusUseCase,
  ConnectOutlookUseCase,
  DisconnectOutlookUseCase,
  CallbackOutlookUseCase,
  ListOutlookMessagesUseCase,
  GetOutlookMessageUseCase,
  GetOutlookThreadUseCase,
  ListOutlookFoldersUseCase,
  SendOutlookMessageUseCase,
  GetOutlookAttachmentUseCase,
];

@Module({
  imports: [InfrastructureModule, SubscriptionModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class OutlookModule {}
