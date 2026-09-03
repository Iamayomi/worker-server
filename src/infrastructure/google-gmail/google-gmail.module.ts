import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DatabaseModule } from "@/infrastructure/database";
import { GoogleGmailService } from "./google-gmail.service";

@Module({
  imports: [ConfigModule, DatabaseModule],
  providers: [GoogleGmailService],
  exports: [GoogleGmailService],
})
export class GoogleGmailModule {}
