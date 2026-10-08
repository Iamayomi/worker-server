import { Module } from "@nestjs/common";
import { UserModule } from "./user/user.module";
import { OtpModule } from "./otp/otp.module";
import { AuthModule } from "./auth/auth.module";
import { UploadModule } from "./upload/upload.module";
import { HealthModule } from "./health/health.module";
import { MetricsModule } from "./metrics/metrics.module";
import { ReferralModule } from "./referral/referral.module";
import { ClientProfileModule } from "./client-profile/client-profile.module";
import { TalentProfileModule } from "./talent-profile/talent-profile.module";
import { JobsModule } from "./jobs/jobs.module";
import { ApplicationsModule } from "./applications/applications.module";
import { SavedJobsModule } from "./saved-jobs/saved-jobs.module";
import { ContentModule } from "./content/content.module";
import { ChatModule } from "./chat/chat.module";
import { SafetyModule } from "./safety/safety.module";
import { FollowsModule } from "./follows/follows.module";
import { AnalyticsModule } from "./analytics/analytics.module";
import { TalentExperienceModule } from "./talent-experience/talent-experience.module";
import { TalentEducationModule } from "./talent-education/talent-education.module";
import { TalentCertModule } from "./talent-cert/talent-cert.module";
import { InterviewModule } from "./interview/interview.module";
import { GoogleModule } from "./google-calendar/google-calendar.module";
import { MicrosoftCalendarModule } from "./microsoft-calendar/microsoft-calendar.module";
import { GmailModule } from "./gmail/gmail.module";
import { OutlookModule } from "./outlook/outlook.module";
import { BillingModule } from "./billing/billing.module";
import { SubscriptionModule } from "./subscription/subscription.module";
import { JobAlertsModule } from "./job-alerts/job-alerts.module";
import { JobRiskModule } from "./job-risk/job-risk.module";
import { EmailTemplateModule } from "./email-template/email-template.module";
import { UserDocumentModule } from "./user-document/user-document.module";
import { UserBadgeModule } from "./user-badge/user-badge.module";

@Module({
  imports: [
    UserModule,
    OtpModule,
    AuthModule,
    UploadModule,
    HealthModule,
    MetricsModule,
    ReferralModule,
    ClientProfileModule,
    TalentProfileModule,
    JobsModule,
    ApplicationsModule,
    SavedJobsModule,
    ContentModule,
    ChatModule,
    SafetyModule,
    FollowsModule,
    AnalyticsModule,
    TalentExperienceModule,
    TalentEducationModule,
    TalentCertModule,
    InterviewModule,
    GoogleModule,
    MicrosoftCalendarModule,
    GmailModule,
    OutlookModule,
    BillingModule,
    SubscriptionModule,
    JobAlertsModule,
    JobRiskModule,
    EmailTemplateModule,
    UserDocumentModule,
    UserBadgeModule,
  ],
  exports: [
    UserModule,
    OtpModule,
    AuthModule,
    UploadModule,
    HealthModule,
    MetricsModule,
    ReferralModule,
    ClientProfileModule,
    TalentProfileModule,
    JobsModule,
    ApplicationsModule,
    SavedJobsModule,
    ContentModule,
    ChatModule,
    SafetyModule,
    FollowsModule,
    AnalyticsModule,
    TalentExperienceModule,
    TalentEducationModule,
    TalentCertModule,
    InterviewModule,
    GoogleModule,
    MicrosoftCalendarModule,
    GmailModule,
    OutlookModule,
    BillingModule,
    SubscriptionModule,
    JobAlertsModule,
    JobRiskModule,
    EmailTemplateModule,
    UserDocumentModule,
    UserBadgeModule,
  ],
})
export class DomainModule {}
