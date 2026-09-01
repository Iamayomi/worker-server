import { Module } from "@nestjs/common";
import { GoogleGmailService } from "./google-gmail.service";
import { DatabaseModule } from "../database";
import { ConfigModule } from "@nestjs/config";

@Module({
  imports: [ConfigModule, DatabaseModule],
  providers: [GoogleGmailService],
  exports: [GoogleGmailService],
})
export class GoogleGmailModule {}
