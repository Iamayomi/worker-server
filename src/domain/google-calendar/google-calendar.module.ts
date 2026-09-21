import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { GetGoogleCalendarStatusUseCase } from "./use-cases/get-google-calendar-status.usecase";
import { ConnectGoogleCalendarUseCase } from "./use-cases/connect-google-calendar.usecase";
import { DisconnectGoogleCalendarUseCase } from "./use-cases/disconnect-google-calendar.usecase";
import { CallbackGoogleCalendarUseCase } from "./use-cases/callback-google-calendar.usecase";

const useCases = [
  GetGoogleCalendarStatusUseCase,
  ConnectGoogleCalendarUseCase,
  DisconnectGoogleCalendarUseCase,
  CallbackGoogleCalendarUseCase,
];

@Module({
  imports: [InfrastructureModule, SubscriptionModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class GoogleCalendarModule {}
