import { Module } from "@nestjs/common";
import { UserModule } from "./user/user.module";
import { OtpModule } from "./otp/otp.module";
import { AuthModule } from "./auth/auth.module";
import { UploadModule } from "./upload/upload.module";
import { ReferralModule } from "./referral/referral.module";
import { ClientProfileModule } from "./client-profile/client-profile.module";
import { TalentProfileModule } from "./talent-profile/talent-profile.module";
import { JobsModule } from "./jobs/jobs.module";
import { ApplicationsModule } from "./applications/applications.module";
import { ContentModule } from "./content/content.module";

@Module({
  imports: [
    UserModule,
    OtpModule,
    AuthModule,
    UploadModule,
    ReferralModule,
    ClientProfileModule,
    TalentProfileModule,
    JobsModule,
    ApplicationsModule,
    ContentModule,
  ],
  exports: [
    UserModule,
    OtpModule,
    AuthModule,
    UploadModule,
    ReferralModule,
    ClientProfileModule,
    TalentProfileModule,
    JobsModule,
    ApplicationsModule,
    ContentModule,
  ],
})
export class DomainModule {}
