import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DatabaseModule } from "@/infrastructure/database";
import { GoogleCalendarService } from "./google-calendar.service";
import { GoogleGmailService } from "./google-gmail.service";
import { GoogleOauthService } from "./google-oauth.service";

@Module({
  imports: [ConfigModule, DatabaseModule],
  providers: [GoogleCalendarService, GoogleGmailService, GoogleOauthService],
  exports: [GoogleCalendarService, GoogleGmailService, GoogleOauthService],
})
export class GoogleModule {}
