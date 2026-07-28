import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomInt } from "crypto";
import { OtpType } from "../enums/otp.enum";
import { StructuredLogger } from "../logging/structured-logger";

/**
 * OTP Utilities
 * Generate and manage One-Time Passwords
 */
@Injectable()
export class OtpUtil {
  private readonly logger = new StructuredLogger(OtpUtil.name);
  constructor(private readonly configService: ConfigService) {}
  /**
   * Generate a 6-digit OTP
   */
  generate6DigitOtp(): string {
    const env =
      this.configService.get<string>("app.node_env") || process.env.NODE_ENV;
    const fixed = this.configService.get<string>("OTP_FIXED_CODE");
    const isNonProd = (env || "development") !== "production";

    // In non-production (dev, staging), use fixed OTP. Default to 123456 if not provided.
    if (isNonProd) {
      const code = fixed && /^\d{6}$/.test(fixed) ? fixed : "123456";
      return code;
    }

    // Production: generate cryptographically secure random 6-digit OTP
    return randomInt(100000, 999999).toString();
  }

  /**
   * Generate OTP with custom length
   */
  generateOtp(length: number = 6): string {
    const min = Math.pow(10, length - 1);
    const max = Math.pow(10, length) - 1;
    return randomInt(min, max + 1).toString();
  }

  /**
   * Generate OTP reference for tracking
   */
  generateOtpReference(
    email: string,
    type:
      OtpType.EMAIL_VERIFICATION | OtpType.LOGIN | OtpType.PASSWORD_RESET | OtpType.INVITATION = OtpType.EMAIL_VERIFICATION,
  ): string {
    const timestamp = Date.now().toString(36);
    const random = randomInt(0, 0xffffff).toString(36).padStart(6, "0");

    this.logger.debug(`Generated OTP reference of type ${type}`, { type });
    return `otp_${type.toLowerCase()}_${timestamp}_${random}`;
  }

  /**
   * Generate alphanumeric OTP (letters + numbers)
   */
  generateAlphanumericOtp(length: number = 6): string {
    const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let result = "";
    for (let i = 0; i < length; i++) {
      result += chars.charAt(randomInt(0, chars.length));
    }
    return result;
  }
}
