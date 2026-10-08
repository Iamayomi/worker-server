import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { ReferralModule } from "@/domain/referral/referral.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { TalentProfileModule } from "@/domain/talent-profile/talent-profile.module";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { BusinessEmailUtil } from "@/common/utils/business-email.utils";
import { LoginUseCase } from "./use-cases/login.usecase";
import { RefreshTokenUseCase } from "./use-cases/refresh-token.usecase";
import { LogoutUseCase } from "./use-cases/logout.usecase";
import { ForgotPasswordUseCase } from "./use-cases/forgot-password.usecase";
import { ResetPasswordUseCase } from "./use-cases/reset-password.usecase";
import { ChangePasswordUseCase } from "./use-cases/change-password.usecase";
import { VerifyEmailUseCase } from "./use-cases/verify-email.usecase";
import { GoogleAuthUseCase } from "./use-cases/google-auth.usecase";
import { MicrosoftAuthUseCase } from "./use-cases/microsoft-auth.usecase";
import { AcceptInviteUseCase } from "./use-cases/accept-invite.usecase";
import { ResendVerificationUseCase } from "./use-cases/resend-verification.usecase";
import { RegisterTalentUseCase } from "./use-cases/register-talent.usecase";
import { RegisterClientUseCase } from "./use-cases/register-client.usecase";
import { CompleteTalentProfileUseCase } from "./use-cases/complete-talent-profile.usecase";
import { CompleteClientProfileUseCase } from "./use-cases/complete-client-profile.usecase";
import { AuthPolicy } from "./policies/auth.policy";

const useCases = [
  LoginUseCase,
  RefreshTokenUseCase,
  LogoutUseCase,
  ForgotPasswordUseCase,
  ResetPasswordUseCase,
  ChangePasswordUseCase,
  VerifyEmailUseCase,
  GoogleAuthUseCase,
  MicrosoftAuthUseCase,
  AcceptInviteUseCase,
  ResendVerificationUseCase,
  RegisterTalentUseCase,
  RegisterClientUseCase,
  CompleteTalentProfileUseCase,
  CompleteClientProfileUseCase,
];

@Module({
  imports: [
    InfrastructureModule,
    ReferralModule,
    SubscriptionModule,
    TalentProfileModule,
  ],
  providers: [
    ...useCases,
    PasswordUtils,
    OtpUtil,
    BusinessEmailUtil,
    AuthPolicy,
  ],
  exports: [...useCases, AuthPolicy],
})
export class AuthModule {}
