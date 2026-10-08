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
import { NotificationPreference } from "./notification-preference/notification-preference.entity";
import { DeviceToken } from "./device-token/device-token.entity";
import { Referral } from "./referral/referral.entity";
import { TalentProfile } from "./talent-profile/talent-profile.entity";
import { ClientProfile } from "./client-profile/client-profile.entity";
import { Job } from "./jobs/job.entity";
import { Application } from "./applications/application.entity";
import { ApplicationEvent } from "./applications/application-event.entity";
import { SavedJob } from "./saved-jobs/saved-job.entity";
import { Article } from "./content/article.entity";
import { Page } from "./content/page.entity";
import { Conversation } from "./chat/conversation.entity";
import { ConversationParticipant } from "./chat/conversation-participant.entity";
import { Message } from "./chat/message.entity";
import { UserReport } from "./safety/user-report.entity";
import { UserBlock } from "./safety/user-block.entity";
import { AuditLog } from "./audit/audit-log.entity";
import { ContentReport } from "./content-report/content-report.entity";
import { AccountLink } from "./account-link/account-link.entity";
import { FraudSignal } from "./fraud-signal/fraud-signal.entity";
import { AnalyticsEvent } from "./analytics/analytics-event.entity";
import { HireRating } from "./hire-rating/hire-rating.entity";
import { UserFollow } from "./follows/follow.entity";
import { WorkExperience } from "./talent-experience/work-experience.entity";
import { Education } from "./talent-education/education.entity";
import { Certification } from "./talent-cert/certification.entity";
import { Interview } from "./interview/interview.entity";
import { InterviewEvent } from "./interview/interview-event.entity";
import { InterviewParticipant } from "./interview/interview-participant.entity";
import { GoogleCalendarToken } from "./google-calendar/google-calendar-token.entity";
import { GoogleGmailToken } from "./google-gmail/google-gmail-token.entity";
import { OutlookToken } from "./outlook/outlook-token.entity";
import { Subscription } from "./billing/subscription.entity";
import { Invoice } from "./billing/invoice.entity";
import { WebhookReceipt } from "./billing/webhook-receipt.entity";
import { JobAlert } from "./job-alerts/job-alert.entity";
import { JobAlertSubscription } from "./job-alerts/job-alert-subscription.entity";
import { JobRiskAssessment } from "./job-risk-assessment/job-risk-assessment.entity";
import { EmailTemplate } from "./email-template/email-template.entity";
import { UserDocument } from "./user-document/user-document.entity";
import { UserBadge } from "./user-badge/user-badge.entity";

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
import { ArticleRepository } from "./content/article.repository";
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
import { GoogleGmailTokenRepository } from "./google-gmail/google-gmail-token.repository";
import { OutlookTokenRepository } from "./outlook/outlook-token.repository";
import { SubscriptionRepository } from "./billing/subscription.repository";
import { InvoiceRepository } from "./billing/invoice.repository";
import { WebhookReceiptRepository } from "./billing/webhook-receipt.repository";
import { JobAlertRepository } from "./job-alerts/job-alert.repository";
import { JobAlertSubscriptionRepository } from "./job-alerts/job-alert-subscription.repository";
import { JobRiskAssessmentRepository } from "./job-risk-assessment/job-risk-assessment.repository";
import { EmailTemplateRepository } from "./email-template/email-template.repository";
import { UserDocumentRepository } from "./user-document/user-document.repository";
import { UserBadgeRepository } from "./user-badge/user-badge.repository";
import { VideoProviderToken } from "./video-provider/video-provider-token.entity";
import { VideoProviderTokenRepository } from "./video-provider/video-provider-token.repository";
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
      NotificationPreference,
      DeviceToken,
      Referral,
      TalentProfile,
      ClientProfile,
      Job,
      Application,
      ApplicationEvent,
      SavedJob,
      Article,
      Page,
      Conversation,
      ConversationParticipant,
      Message,
      UserReport,
      UserBlock,
      AuditLog,
      ContentReport,
      AccountLink,
      FraudSignal,
      AnalyticsEvent,
      HireRating,
      UserFollow,
      WorkExperience,
      Education,
      Certification,
      Interview,
      InterviewEvent,
      InterviewParticipant,
      GoogleCalendarToken,
      GoogleGmailToken,
      OutlookToken,
      Subscription,
      Invoice,
      WebhookReceipt,
      JobAlert,
      JobAlertSubscription,
      JobRiskAssessment,
      EmailTemplate,
      UserDocument,
      UserBadge,
      VideoProviderToken,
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
    ArticleRepository,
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
    GoogleGmailTokenRepository,
    OutlookTokenRepository,
    SubscriptionRepository,
    InvoiceRepository,
    WebhookReceiptRepository,
    JobAlertRepository,
    JobAlertSubscriptionRepository,
    JobRiskAssessmentRepository,
    EmailTemplateRepository,
    UserDocumentRepository,
    UserBadgeRepository,
    VideoProviderTokenRepository,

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
    ArticleRepository,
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
    GoogleGmailTokenRepository,
    OutlookTokenRepository,
    SubscriptionRepository,
    InvoiceRepository,
    WebhookReceiptRepository,
    JobAlertRepository,
    JobAlertSubscriptionRepository,
    JobRiskAssessmentRepository,
    EmailTemplateRepository,
    UserDocumentRepository,
    UserBadgeRepository,
    VideoProviderTokenRepository,

    ReferralUtil,
    EncryptionUtil,

    DatabaseConnectionLogger,
  ],
})
export class DatabaseModule {}
