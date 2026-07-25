import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { RegisterUseCase } from "./use-cases/register.usecase";
import { LoginUseCase } from "./use-cases/login.usecase";
import { RefreshTokenUseCase } from "./use-cases/refresh-token.usecase";
import { LogoutUseCase } from "./use-cases/logout.usecase";
import { ForgotPasswordUseCase } from "./use-cases/forgot-password.usecase";
import { ResetPasswordUseCase } from "./use-cases/reset-password.usecase";
import { VerifyEmailUseCase } from "./use-cases/verify-email.usecase";
import { GoogleAuthUseCase } from "./use-cases/google-auth.usecase";

const useCases = [
  RegisterUseCase,
  LoginUseCase,
  RefreshTokenUseCase,
  LogoutUseCase,
  ForgotPasswordUseCase,
  ResetPasswordUseCase,
  VerifyEmailUseCase,
  GoogleAuthUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases, PasswordUtils, OtpUtil],
  exports: [...useCases],
})
export class AuthModule {}
