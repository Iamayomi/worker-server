import { Inject, Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { OtpUtil } from "@/common/utils/otp.util";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { Otp } from "../entities/otp.entity";
import { ResponseBuilder } from "@/common/responses";
import { OTP_REPOSITORY } from "@/infrastructure/database/database.module";
import { IApiResponse } from "@/common/interface/response.interface";
import { StoreOtpDto } from "@/presentation/otp/dto/otp.dto";
import { StoreOtpData } from "../interface/otp.interface";

@Injectable()
export class StoreOtpUseCase {
  private readonly logger = new StructuredLogger(StoreOtpUseCase.name);

  constructor(
    @Inject(OTP_REPOSITORY)
    private readonly otpRepo: OtpRepository,
    private readonly otpUtil: OtpUtil,
  ) {}

  async execute(data: StoreOtpDto): Promise<IApiResponse<StoreOtpData>> {
    try {
      const { userId, email, type } = data;

      const code = this.otpUtil.generate6DigitOtp();
      const reference = this.otpUtil.generateOtpReference(
        email,
        type.toUpperCase() as any,
      );
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const otpEntity = Otp.create({
        reference,
        otp: code,
        userId,
        email,
        type,
        expiresAt,
      });

      const otpProps = otpEntity.snapshot();
      const savedEntity = await this.otpRepo.create({
        reference: otpProps.reference,
        otp: otpProps.otp,
        userId: otpProps.userId,
        email: otpProps.email,
        type: otpProps.type,
        status: otpProps.status,
        attempts: otpProps.attempts,
        maxAttempts: otpProps.maxAttempts,
        expiresAt: otpProps.expiresAt,
      });
      const saved = this.otpRepo.toDomain(savedEntity);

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
      this.logger.error("Store OTP failed", error);
      return ResponseBuilder.internalError("Failed to store OTP");
    }
  }
}
