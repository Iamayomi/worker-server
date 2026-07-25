import { Global, Module, OnModuleInit } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { DataSource } from "typeorm";

import { createTypeOrmOptions } from "./database.config";
import { StructuredLogger } from "@/common/logging/structured-logger";
// Import all entities
import { User } from "./user/user.entity";
import { OtpCode } from "./otp/otp.entity";
import { Conversation } from "./chat/conversation.entity";
import { ConversationParticipant } from "./chat/conversationParticipant.entity";
import { Message } from "./chat/message.entity";
import { Notification } from "./notification/notification.entity";

// Import all repositories
import { UserRepository } from "./user/user.repository";
import { OtpRepository } from "./otp/otp.repository";
import { NotificationRepository } from "./notification/notification.repository";
import {
  ConversationRepository,
  MessageRepository,
} from "./chat/chat.repository";

export class DatabaseConnectionLogger implements OnModuleInit {
  private readonly logger = new StructuredLogger("DatabaseModule");

  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit(): Promise<void> {
    try {
      if (!this.dataSource) {
        this.logger.warn("DataSource not available");
        return;
      }

      const initialized = !!this.dataSource.isInitialized;
      this.logger.info("PostgreSQL connected", { initialized });
    } catch (error) {
      this.logger.error(
        "Failed to log database status",
        error instanceof Error ? error : new Error(String(error)),
      );
    }
  }
}

export const USER_REPOSITORY = "USER_REPOSITORY";
export const OTP_REPOSITORY = "OTP_REPOSITORY";
export const CONVERSATION_REPOSITORY = "CONVERSATION_REPOSITORY";
export const MESSAGE_REPOSITORY = "MESSAGE_REPOSITORY";
export const NOTIFICATION_REPOSITORY = "NOTIFICATION_REPOSITORY";

@Global()
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: createTypeOrmOptions,
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([
      User,
      OtpCode,
      Conversation,
      ConversationParticipant,
      Message,
      Notification,
    ]),
  ],
  providers: [
    UserRepository,
    OtpRepository,
    ConversationRepository,
    MessageRepository,
    NotificationRepository,

    { provide: USER_REPOSITORY, useExisting: UserRepository },
    { provide: OTP_REPOSITORY, useExisting: OtpRepository },
    { provide: CONVERSATION_REPOSITORY, useExisting: ConversationRepository },
    { provide: MESSAGE_REPOSITORY, useExisting: MessageRepository },
    { provide: NOTIFICATION_REPOSITORY, useExisting: NotificationRepository },

    DatabaseConnectionLogger,
  ],
  exports: [
    TypeOrmModule,
    UserRepository,
    OtpRepository,
    ConversationRepository,
    MessageRepository,
    NotificationRepository,
    USER_REPOSITORY,
    OTP_REPOSITORY,
    CONVERSATION_REPOSITORY,
    MESSAGE_REPOSITORY,
    NOTIFICATION_REPOSITORY,
    DatabaseConnectionLogger,
  ],
})
export class DatabaseModule {}
