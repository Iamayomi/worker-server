import { Module } from "@nestjs/common";
import { UserModule } from "./user/user.module";
import { OtpModule } from "./otp/otp.module";
import { AuthModule } from "./auth/auth.module";
import { UploadModule } from "./upload/upload.module";
import { ReferralModule } from "./referral/referral.module";
import { ClientProfileModule } from "./client-profile/client-profile.module";

@Module({
  imports: [
    UserModule,
    OtpModule,
    AuthModule,
    UploadModule,
    ReferralModule,
    ClientProfileModule,
  ],
  exports: [
    UserModule,
    OtpModule,
    AuthModule,
    UploadModule,
    ReferralModule,
    ClientProfileModule,
  ],
})
export class DomainModule {}
