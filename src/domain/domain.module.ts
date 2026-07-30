import { Module } from "@nestjs/common";
import { UserModule } from "./user/user.module";
import { OtpModule } from "./otp/otp.module";
import { AuthModule } from "./auth/auth.module";
import { ChatModule } from "./chat/chat.module";
import { TalentModule } from "./talent/talent.module";
import { ClientModule } from "./client/client.module";
import { PartnerModule } from "./partner/partner.module";
import { JobsModule } from "./jobs/jobs.module";
import { ApplicationsModule } from "./applications/applications.module";
import { AuditModule } from "./audit/audit.module";
import { UploadModule } from "./upload/upload.module";
import { CommunityModule } from "./community/community.module";

@Module({
  imports: [
    UserModule,
    OtpModule,
    AuthModule,
    ChatModule,
    TalentModule,
    ClientModule,
    PartnerModule,
    JobsModule,
    ApplicationsModule,
    UploadModule,
    AuditModule,
    CommunityModule,
  ],
  exports: [
    UserModule,
    OtpModule,
    AuthModule,
    ChatModule,
    TalentModule,
    ClientModule,
    PartnerModule,
    JobsModule,
    ApplicationsModule,
    UploadModule,
    AuditModule,
    CommunityModule,
  ],
})
export class DomainModule {}
