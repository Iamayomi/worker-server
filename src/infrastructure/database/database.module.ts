import { Global, Module, OnModuleInit } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { DataSource } from "typeorm";

import { createTypeOrmOptions } from "./database.config";
import { DatabaseWarmupService } from "./database-warmup.service";
import { StructuredLogger } from "@/common/logging/structured-logger";
// Import all entities
import { User } from "./user/user.entity";
import { OtpCode } from "./otp/otp.entity";
import { Notification } from "./notification/notification.entity";
import { NotificationPreferenceEntity } from "./notification-preference/notification-preference.entity";
import { DeviceTokenEntity } from "./device-token/device-token.entity";
import { ReferralEntity } from "./referral/referral.entity";
import { TalentProfileEntity } from "./talent-profile/talent-profile.entity";
import { ClientProfileEntity } from "./client-profile/client-profile.entity";
import { JobEntity } from "./jobs/job.entity";
import { ApplicationEntity } from "./applications/application.entity";
import { ApplicationEventEntity } from "./applications/application-event.entity";
import { SavedJobEntity } from "./saved-jobs/saved-job.entity";
import { PostEntity } from "./content/post.entity";
import { PageEntity } from "./content/page.entity";
import { ConversationEntity } from "./chat/conversation.entity";
import { ConversationParticipantEntity } from "./chat/conversation-participant.entity";
import { MessageEntity } from "./chat/message.entity";
import { UserReportEntity } from "./safety/user-report.entity";
import { UserBlockEntity } from "./safety/user-block.entity";
import { AuditLogEntity } from "./audit/audit-log.entity";
import { ContentReportEntity } from "./content-report/content-report.entity";
import { AccountLinkEntity } from "./account-link/account-link.entity";
import { FraudSignalEntity } from "./fraud-signal/fraud-signal.entity";
import { AnalyticsEventEntity } from "./analytics/analytics-event.entity";
import { HireRatingEntity } from "./hire-rating/hire-rating.entity";
import { UserFollowEntity } from "./follows/follow.entity";
import { WorkExperienceEntity } from "./talent-experience/work-experience.entity";
import { EducationEntity } from "./talent-education/education.entity";
import { CertificationEntity } from "./talent-cert/certification.entity";
import { InterviewEntity } from "./interview/interview.entity";
import { InterviewEventEntity } from "./interview/interview-event.entity";
import { InterviewParticipantEntity } from "./interview/interview-participant.entity";
import { GoogleCalendarTokenEntity } from "./google-calendar/google-calendar-token.entity";
import { CommunityEntity } from "./community/community.entity";
import { CommunityMemberEntity } from "./community/community-member.entity";
import { CommunityPostEntity } from "./community/community-post.entity";
import { CommunityCommentEntity } from "./community/community-comment.entity";
import { CommunityEventEntity } from "./community/community-event.entity";
import { EventRsvpEntity } from "./community/event-rsvp.entity";
import { CommunityPostLikeEntity } from "./community/community-post-like.entity";

// Import all repositories
import { UserRepository } from "./user/user.repository";
import { OtpRepository } from "./otp/otp.repository";
import { NotificationRepository } from "./notification/notification.repository";
import { NotificationPreferenceRepository } from "./notification-preference/notification-preference.repository";
import { DeviceTokenRepository } from "./device-token/device-token.repository";
import { ReferralRepository } from "./referral/referral.repository";
import { TalentProfileRepository } from "./talent-profile/talent-profile.repository";
import { ClientProfileRepository } from "./client-profile/client-profile.repository";
import { JobRepository } from "./jobs/job.repository";
import { ApplicationRepository } from "./applications/application.repository";
import { SavedJobRepository } from "./saved-jobs/saved-job.repository";
import { PostRepository } from "./content/post.repository";
import { PageRepository } from "./content/page.repository";
import { ConversationRepository } from "./chat/conversation.repository";
import { ConversationParticipantRepository } from "./chat/conversation-participant.repository";
import { MessageRepository } from "./chat/message.repository";
import { UserReportRepository } from "./safety/user-report.repository";
import { UserBlockRepository } from "./safety/user-block.repository";
import { AuditLogRepository } from "./audit/audit-log.repository";
import { ContentReportRepository } from "./content-report/content-report.repository";
import { AccountLinkRepository } from "./account-link/account-link.repository";
import { FraudSignalRepository } from "./fraud-signal/fraud-signal.repository";
import { AnalyticsEventRepository } from "./analytics/analytics-event.repository";
import { HireRatingRepository } from "./hire-rating/hire-rating.repository";
import { WorkExperienceRepository } from "./talent-experience/work-experience.repository";
import { EducationRepository } from "./talent-education/education.repository";
import { CertificationRepository } from "./talent-cert/certification.repository";
import { FollowRepository } from "./follows/follow.repository";
import { InterviewRepository } from "./interview/interview.repository";
import { GoogleCalendarTokenRepository } from "./google-calendar/google-calendar-token.repository";
import { CommunityRepository } from "./community/community.repository";
import { CommunityMemberRepository } from "./community/community-member.repository";
import { CommunityPostRepository } from "./community/community-post.repository";
import { CommunityCommentRepository } from "./community/community-comment.repository";
import { CommunityEventRepository } from "./community/community-event.repository";
import { EventRsvpRepository } from "./community/event-rsvp.repository";
import { CommunityPostLikeRepository } from "./community/community-post-like.repository";
import { ReferralUtil } from "@/common/utils/referral.util";
import { EncryptionUtil } from "@/common/utils/encryption.utils";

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
      Notification,
      NotificationPreferenceEntity,
      DeviceTokenEntity,
      ReferralEntity,
      TalentProfileEntity,
      ClientProfileEntity,
      JobEntity,
      ApplicationEntity,
      ApplicationEventEntity,
      SavedJobEntity,
      PostEntity,
      PageEntity,
      ConversationEntity,
      ConversationParticipantEntity,
      MessageEntity,
      UserReportEntity,
      UserBlockEntity,
      AuditLogEntity,
      ContentReportEntity,
      AccountLinkEntity,
      FraudSignalEntity,
      AnalyticsEventEntity,
      HireRatingEntity,
      UserFollowEntity,
      WorkExperienceEntity,
      EducationEntity,
      CertificationEntity,
      InterviewEntity,
      InterviewEventEntity,
      InterviewParticipantEntity,
      GoogleCalendarTokenEntity,
      CommunityEntity,
      CommunityMemberEntity,
      CommunityPostEntity,
      CommunityCommentEntity,
      CommunityEventEntity,
      EventRsvpEntity,
      CommunityPostLikeEntity,
    ]),
  ],
  providers: [
    UserRepository,
    OtpRepository,
    NotificationRepository,
    NotificationPreferenceRepository,
    DeviceTokenRepository,
    ReferralRepository,
    TalentProfileRepository,
    ClientProfileRepository,
    JobRepository,
    ApplicationRepository,
    SavedJobRepository,
    PostRepository,
    PageRepository,
    ConversationRepository,
    ConversationParticipantRepository,
    MessageRepository,
    UserReportRepository,
    UserBlockRepository,
    AuditLogRepository,
    ContentReportRepository,
    AccountLinkRepository,
    FraudSignalRepository,
    AnalyticsEventRepository,
    HireRatingRepository,

    WorkExperienceRepository,
    EducationRepository,
    CertificationRepository,

    FollowRepository,
    InterviewRepository,
    GoogleCalendarTokenRepository,

    CommunityRepository,
    CommunityMemberRepository,
    CommunityPostRepository,
    CommunityCommentRepository,
    CommunityEventRepository,
    EventRsvpRepository,
    CommunityPostLikeRepository,

    ReferralUtil,
    EncryptionUtil,

    DatabaseConnectionLogger,
    DatabaseWarmupService,
  ],
  exports: [
    TypeOrmModule,
    UserRepository,
    OtpRepository,
    NotificationRepository,
    NotificationPreferenceRepository,
    DeviceTokenRepository,
    ReferralRepository,
    TalentProfileRepository,
    ClientProfileRepository,
    JobRepository,
    ApplicationRepository,
    SavedJobRepository,
    PostRepository,
    PageRepository,
    ConversationRepository,
    ConversationParticipantRepository,
    MessageRepository,
    UserReportRepository,
    UserBlockRepository,
    AuditLogRepository,
    ContentReportRepository,
    AccountLinkRepository,
    FraudSignalRepository,
    AnalyticsEventRepository,
    HireRatingRepository,

    WorkExperienceRepository,
    EducationRepository,
    CertificationRepository,

    FollowRepository,
    InterviewRepository,
    GoogleCalendarTokenRepository,

    CommunityRepository,
    CommunityMemberRepository,
    CommunityPostRepository,
    CommunityCommentRepository,
    CommunityEventRepository,
    EventRsvpRepository,
    CommunityPostLikeRepository,

    ReferralUtil,
    EncryptionUtil,

    DatabaseConnectionLogger,
  ],
})
export class DatabaseModule {}
