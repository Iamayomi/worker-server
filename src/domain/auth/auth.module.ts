import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { LoginUseCase } from "./use-cases/login.usecase";
import { RefreshTokenUseCase } from "./use-cases/refresh-token.usecase";
import { LogoutUseCase } from "./use-cases/logout.usecase";
import { ForgotPasswordUseCase } from "./use-cases/forgot-password.usecase";
import { ResetPasswordUseCase } from "./use-cases/reset-password.usecase";
import { VerifyEmailUseCase } from "./use-cases/verify-email.usecase";
import { GoogleAuthUseCase } from "./use-cases/google-auth.usecase";
import { InviteUserUseCase } from "./use-cases/invite-user.usecase";
import { AcceptInviteUseCase } from "./use-cases/accept-invite.usecase";
import { RegisterTalentUseCase } from "./use-cases/register-talent.usecase";
import { CompleteTalentProfileUseCase } from "./use-cases/complete-talent-profile.usecase";
import { RegisterClientUseCase } from "./use-cases/register-client.usecase";
import { CompleteClientProfileUseCase } from "./use-cases/complete-client-profile.usecase";
import { RegisterPartnerUseCase } from "./use-cases/register-partner.usecase";

const useCases = [
  LoginUseCase,
  RefreshTokenUseCase,
  LogoutUseCase,
  ForgotPasswordUseCase,
  ResetPasswordUseCase,
  VerifyEmailUseCase,
  GoogleAuthUseCase,
  InviteUserUseCase,
  AcceptInviteUseCase,
  RegisterTalentUseCase,
  CompleteTalentProfileUseCase,
  RegisterClientUseCase,
  CompleteClientProfileUseCase,
  RegisterPartnerUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases, PasswordUtils, OtpUtil],
  exports: [...useCases],
})
export class AuthModule {}
