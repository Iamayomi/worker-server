import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DatabaseModule } from "@/infrastructure/database";
import { GoogleCalendarService } from "./google-calendar.service";

@Module({
  imports: [ConfigModule, DatabaseModule],
  providers: [GoogleCalendarService],
  exports: [GoogleCalendarService],
})
export class GoogleCalendarModule {}
