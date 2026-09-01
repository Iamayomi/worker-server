import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { GetGoogleGmailStatusUseCase } from "./use-cases/get-google-gmail-status.usecase";
import { ConnectGoogleGmailUseCase } from "./use-cases/connect-google-gmail.usecase";
import { DisconnectGoogleGmailUseCase } from "./use-cases/disconnect-google-gmail.usecase";
import { ListGmailMessagesUseCase } from "./use-cases/list-gmail-messages.usecase";
import { GetGmailMessageDetailsUseCase } from "./use-cases/get-gmail-message-details.usecase";

const useCases = [
  GetGoogleGmailStatusUseCase,
  ConnectGoogleGmailUseCase,
  DisconnectGoogleGmailUseCase,
  ListGmailMessagesUseCase,
  GetGmailMessageDetailsUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class GoogleGmailModule {}
