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
import { TalentEntity } from "./talent/talent.entity";
import { WorkExperienceEntity } from "./talent-experience/work-experience.entity";
import { EducationEntity } from "./talent-edu/education.entity";
import { CertificationEntity } from "./talent-cert/certification.entity";
import { ClientEntity } from "./client/client.entity";
import { PartnerEntity } from "./partner/partner.entity";
import { JobEntity } from "./jobs/job.entity";
import { ApplicationEntity } from "./applications/application.entity";
import { AuditEntity } from "./audit/audit.entity";
import { ResumeEntity } from "./talent-resume/resume.entity";
import { DeviceTokenEntity } from "./device-token/device-token.entity";
import { CommunityEntity } from "./community/community.entity";
import { CommunityMemberEntity } from "./community/community-member.entity";
import { PostEntity } from "./community/post.entity";
import { CommentEntity } from "./community/comment.entity";
import { ReferralEntity } from "./referral/referral.entity";

// Import all repositories
import { UserRepository } from "./user/user.repository";
import { OtpRepository } from "./otp/otp.repository";
import { NotificationRepository } from "./notification/notification.repository";
import {
  ConversationRepository,
  MessageRepository,
} from "./chat/chat.repository";
import { TalentRepository } from "./talent/talent.repository";
import { WorkExperienceRepository } from "./talent-experience/work-experience.repository";
import { EducationRepository } from "./talent-edu/education.repository";
import { CertificationRepository } from "./talent-cert/certification.repository";
import { ClientRepository } from "./client/client.repository";
import { PartnerRepository } from "./partner/partner.repository";
import { JobRepository } from "./jobs/job.repository";
import { ApplicationRepository } from "./applications/application.repository";
import { AuditRepository } from "./audit/audit.repository";
import { ResumeRepository } from "./talent-resume/resume.repository";
import { DeviceTokenRepository } from "./device-token/device-token.repository";
import { CommunityRepository } from "./community/community.repository";
import { CommunityMemberRepository } from "./community/community-member.repository";
import { PostRepository } from "./community/post.repository";
import { CommentRepository } from "./community/comment.repository";
import { ReferralRepository } from "./referral/referral.repository";

export class DatabaseConnectionLogger implements OnModuleInit {
  private readonly logger = new StructuredLogger("DatabaseModule");

  constructor(private readonly dataSource: DataSource) {}

  onModuleInit(): void {
    try {
      if (!this.dataSource) {
        this.logger.warn("DataSource not available");
        return;
      }

      const initialized = !!this.dataSource.isInitialized;
      this.logger.info("PostgreSQL connected", { initialized });
    } catch (error) {
      this.logger.error("Failed to log database status", error);
    }
  }
}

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
      TalentEntity,
      WorkExperienceEntity,
      EducationEntity,
      CertificationEntity,
      ClientEntity,
      PartnerEntity,
      JobEntity,
      ApplicationEntity,
      AuditEntity,
      ResumeEntity,
      DeviceTokenEntity,
      CommunityEntity,
      CommunityMemberEntity,
      PostEntity,
      CommentEntity,
      ReferralEntity,
    ]),
  ],
  providers: [
    UserRepository,
    OtpRepository,
    ConversationRepository,
    MessageRepository,
    NotificationRepository,
    TalentRepository,
    WorkExperienceRepository,
    EducationRepository,
    CertificationRepository,
    ClientRepository,
    PartnerRepository,
    JobRepository,
    ApplicationRepository,
    AuditRepository,
    ResumeRepository,
    DeviceTokenRepository,
    CommunityRepository,
    CommunityMemberRepository,
    PostRepository,
    CommentRepository,
    ReferralRepository,

    DatabaseConnectionLogger,
  ],
  exports: [
    TypeOrmModule,
    UserRepository,
    OtpRepository,
    ConversationRepository,
    MessageRepository,
    NotificationRepository,
    TalentRepository,
    WorkExperienceRepository,
    EducationRepository,
    CertificationRepository,
    ClientRepository,
    PartnerRepository,
    JobRepository,
    ApplicationRepository,
    AuditRepository,
    ResumeRepository,
    DeviceTokenRepository,
    CommunityRepository,
    CommunityMemberRepository,
    PostRepository,
    CommentRepository,
    ReferralRepository,

    DatabaseConnectionLogger,
  ],
})
export class DatabaseModule {}
