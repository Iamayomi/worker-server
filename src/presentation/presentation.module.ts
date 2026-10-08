import { Module } from "@nestjs/common";
import { InfrastructureModule } from "../infrastructure/infrastructure.module";
import { DomainModule } from "@/domain/domain.module";
import { ChatGatewayModule } from "@/infrastructure/chat/chat-gateway.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { HealthController } from "./health/health.controller";
import { AuthController } from "./auth/auth.controller";
import { UserController } from "./user/user.controller";
import { SessionController } from "./session/session.controller";
import { UploadController } from "./upload/upload.controller";
import { NotificationsController } from "./notifications/notifications.controller";
import { ReferralController } from "./referral/referral.controller";
import { ClientProfileController } from "./client-profile/client-profile.controller";
import { TalentProfileController } from "./talent-profile/talent-profile.controller";
import { JobsController } from "./jobs/jobs.controller";
import { ApplicationsController } from "./applications/applications.controller";
import { SavedJobsController } from "./saved-jobs/saved-jobs.controller";
import { ContentController } from "./content/content.controller";
import { ContentPageController } from "./content/content-page.controller";
import { ChatController } from "./chat/chat.controller";
import { SafetyController } from "./safety/safety.controller";
import { FollowsController } from "./follows/follows.controller";
import { AnalyticsController } from "./analytics/analytics.controller";
import { TalentExperienceController } from "./talent-experience/talent-experience.controller";
import { TalentEducationController } from "./talent-education/talent-education.controller";
import { TalentCertController } from "./talent-cert/talent-cert.controller";
import { InterviewController } from "./interview/interview.controller";
import { GoogleCalendarController } from "./google-calendar/google-calendar.controller";
import { MicrosoftCalendarController } from "./microsoft-calendar/microsoft-calendar.controller";
import { InterviewProvidersController } from "./interview-providers/interview-providers.controller";
import { GmailController } from "./gmail/gmail.controller";
import { OutlookController } from "./outlook/outlook.controller";
import { BillingController } from "./billing/billing.controller";
import { AdminBillingController } from "./billing/admin-billing.controller";
import { JobAlertsController } from "./job-alerts/job-alerts.controller";
import { JobRiskController } from "./job-risk/job-risk.controller";
import { EmailTemplateController } from "./email-template/email-template.controller";
import { DocumentVerificationController } from "./user-document/document-verification.controller";
import { AdminDocumentVerificationController } from "./user-document/admin-document-verification.controller";
import { UserBadgeController } from "./user-badge/user-badge.controller";

@Module({
  imports: [
    InfrastructureModule,
    DomainModule,
    ChatGatewayModule,
    SubscriptionModule,
  ],
  controllers: [
    HealthController,
    AuthController,
    UserController,
    SessionController,
    UploadController,
    NotificationsController,
    ReferralController,
    ClientProfileController,
    TalentProfileController,
    JobsController,
    ApplicationsController,
    SavedJobsController,
    ContentController,
    ContentPageController,
    ChatController,
    SafetyController,
    FollowsController,
    AnalyticsController,
    TalentExperienceController,
    TalentEducationController,
    TalentCertController,
    InterviewController,
    GoogleCalendarController,
    MicrosoftCalendarController,
    InterviewProvidersController,
    GmailController,
    OutlookController,
    BillingController,
    AdminBillingController,
    JobAlertsController,
    JobRiskController,
    EmailTemplateController,
    UploadController,
    DocumentVerificationController,
    AdminDocumentVerificationController,
    UserBadgeController,
  ],
})
export class PresentationModule {}
