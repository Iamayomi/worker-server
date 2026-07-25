import { Module } from "@nestjs/common";
import { UserModule } from "./user/user.module";
import { OtpModule } from "./otp/otp.module";
import { AuthModule } from "./auth/auth.module";
import { ChatModule } from "./chat/chat.module";

@Module({
  imports: [UserModule, OtpModule, AuthModule, ChatModule],
  exports: [UserModule, OtpModule, AuthModule, ChatModule],
})
export class DomainModule {}
