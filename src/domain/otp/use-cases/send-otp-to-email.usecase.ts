import { Injectable } from "@nestjs/common";
import { OtpType } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { OtpUtil } from "@/common/utils/otp.util";
import { OtpRepository } from "@/infrastructure/database/otp/otp.repository";
import { Otp } from "../entities/otp.entity";
import { ResponseBuilder } from "@/common/responses";
import { ResendService } from "@/infrastructure/resend/resend.service";
import { EmailTemplateName } from "@/common";
import { IApiResponse } from "@/common/interface/response.interface";
import { SendOtpToEmailDto } from "@/presentation/otp/dto/otp.dto";
import { SendOtpToEmailData } from "../interface/otp.interface";

/**
 * SendOtpToEmailUseCase
 * Generates and sends an OTP code to the specified email
 */
@Injectable()
export class SendOtpToEmailUseCase {
  private readonly logger = new StructuredLogger(SendOtpToEmailUseCase.name);

  private readonly otpTemplateMap: Record<OtpType, EmailTemplateName> = {
    [OtpType.EMAIL_VERIFICATION]: EmailTemplateName.EMAIL_VERIFICATION,
    [OtpType.PASSWORD_RESET]: EmailTemplateName.PASSWORD_RESET,
    [OtpType.LOGIN]: EmailTemplateName.EMAIL_VERIFICATION,
    [OtpType.INVITATION]: EmailTemplateName.TEAM_INVITATION,
  };

  constructor(
    private readonly otpRepo: OtpRepository,
    private readonly otpUtil: OtpUtil,
    private readonly resendService: ResendService,
  ) {}

  async execute(
    data: SendOtpToEmailDto,
  ): Promise<IApiResponse<SendOtpToEmailData>> {
    try {
      const { userId, email, type } = data;

      await this.otpRepo.invalidatePendingOtps(userId, type);

      const code = this.otpUtil.generate6DigitOtp();
      const reference = this.otpUtil.generateOtpReference(
        email,
        type.toUpperCase() as any,
      );
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const otpEntity = Otp.create({
        reference,
        otp: code,
        user_id: userId,
        email,
        type,
        expires_at: expiresAt,
      });

      const otpProps = otpEntity.snapshot();
      const savedEntity = await this.otpRepo.create({
        reference: otpProps.reference,
        otp: otpProps.otp,
        user_id: otpProps.user_id,
        email: otpProps.email,
        type: otpProps.type,
        status: otpProps.status,
        attempts: otpProps.attempts,
        max_attempts: otpProps.max_attempts,
        expires_at: otpProps.expires_at,
      });
      const saved = this.otpRepo.toDomain(savedEntity);

      const template =
        this.otpTemplateMap[type] || EmailTemplateName.EMAIL_VERIFICATION;

      await this.resendService.sendEmail({
        to: email,
        template,
        templateData: { code, name: email.split("@")[0] },
      });

      this.logger.info("OTP email sent", {
        userId,
        email,
        type,
        reference: saved.reference,
      });

      return ResponseBuilder.success(
        {
          reference: saved.reference,
          expiresAt: saved.expiresAt,
        },
        "OTP sent to email successfully",
        201,
      );
    } catch (error) {
      this.logger.error("Send OTP to email failed", error);
      return ResponseBuilder.internalError("Failed to send OTP to email");
    }
  }
}
