import { Inject, Injectable } from "@nestjs/common";
import { OtpType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { OtpUtil } from "@/common/utils/otp.util";
import { IOtpRepository } from "../interface/otp.repository.interface";
import { Otp } from "../entities/otp.entity";
import { ResponseBuilder } from "@/common/responses";
import { OTP_REPOSITORY } from "@/infrastructure/database/database.module";
import { StoreOtpInput } from "../interface";

@Injectable()
export class StoreOtpUseCase {
  private readonly logger = new StructuredLogger(StoreOtpUseCase.name);

  constructor(
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: IOtpRepository,
    private readonly otpUtil: OtpUtil,
  ) {}

  async execute(input: StoreOtpInput) {
    try {
      const { userId, email, type } = input;

      const code = this.otpUtil.generate6DigitOtp();
      const reference = this.otpUtil.generateOtpReference(email, type.toUpperCase() as any);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const otpEntity = Otp.create({
        reference,
        otp: code,
        userId,
        email,
        type,
        expiresAt,
      });

      const saved = await this.otpRepo.create(otpEntity);

      this.logger.info("OTP stored successfully", {
        userId,
        type,
        reference: saved.reference,
      });

      return ResponseBuilder.success(
        {
          id: saved.id,
          reference: saved.reference,
          otp: saved.otp,
          expiresAt: saved.expiresAt,
        },
        "OTP stored successfully",
        201,
      );
    } catch (error) {
      this.logger.error("Store OTP failed", error instanceof Error ? error : new Error(String(error)));
      return ResponseBuilder.internalError("Failed to store OTP");
    }
  }
}
