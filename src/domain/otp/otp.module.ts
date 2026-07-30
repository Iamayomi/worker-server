import { Module } from "@nestjs/common";
import { StoreOtpUseCase } from "./use-cases/store-otp.usecase";
import { VerifyOtpUseCase } from "./use-cases/verify-otp.usecase";
import { VerifyOtpReferenceUseCase } from "./use-cases/verify-otp-reference.usecase";
import { SendOtpToEmailUseCase } from "./use-cases/send-otp-to-email.usecase";
import { QueueModule } from "@/infrastructure/queue/queue.module";
import { OtpUtil } from "@/common/utils/otp.util";
import { OtpPolicy } from "./policies/otp.policy";

const useCases = [
  StoreOtpUseCase,
  VerifyOtpUseCase,
  VerifyOtpReferenceUseCase,
  SendOtpToEmailUseCase,
];

@Module({
  imports: [QueueModule],
  providers: [...useCases, OtpUtil, OtpPolicy],
  exports: [...useCases, OtpPolicy],
})
export class OtpModule {}
