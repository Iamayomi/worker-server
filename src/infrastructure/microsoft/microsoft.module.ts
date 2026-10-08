import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DatabaseModule } from "@/infrastructure/database";
import { MicrosoftCalendarService } from "./microsoft-calendar.service";
import { MicrosoftOauthService } from "./microsoft-oauth.service";
import { MicrosoftOutlookService } from "./microsoft-outlook.service";
import { OutlookTokenRepository } from "@/infrastructure/database/outlook/outlook-token.repository";

@Module({
  imports: [ConfigModule, DatabaseModule],
  providers: [
    MicrosoftCalendarService,
    MicrosoftOauthService,
    MicrosoftOutlookService,
    OutlookTokenRepository,
  ],
  exports: [
    MicrosoftCalendarService,
    MicrosoftOauthService,
    MicrosoftOutlookService,
  ],
})
export class MicrosoftModule {}
