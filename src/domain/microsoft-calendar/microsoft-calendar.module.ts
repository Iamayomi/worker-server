import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { GetMicrosoftCalendarStatusUseCase } from "./use-cases/get-microsoft-calendar-status.usecase";
import { ConnectMicrosoftCalendarUseCase } from "./use-cases/connect-microsoft-calendar.usecase";
import { DisconnectMicrosoftCalendarUseCase } from "./use-cases/disconnect-microsoft-calendar.usecase";
import { CallbackMicrosoftCalendarUseCase } from "./use-cases/callback-microsoft-calendar.usecase";

const useCases = [
  GetMicrosoftCalendarStatusUseCase,
  ConnectMicrosoftCalendarUseCase,
  DisconnectMicrosoftCalendarUseCase,
  CallbackMicrosoftCalendarUseCase,
];

@Module({
  imports: [InfrastructureModule, SubscriptionModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class MicrosoftCalendarModule {}
