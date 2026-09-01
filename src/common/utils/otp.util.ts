import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomInt } from "crypto";
import { hash, compare } from "bcryptjs";
import { OtpType } from "../enums/otp.enum";
import { StructuredLogger } from "../logging/structured-logger";

/**
 * Default OTP configuration
 */
export const DEFAULT_OTP_LENGTH = 6;
export const DEFAULT_OTP_LIFETIME_MS = 10 * 60 * 1000;

/**
 * bcrypt cost factor for OTP hashing.
 * Lower than password cost (12) because OTPs are short-lived secrets
 * verified frequently and must not burden the CPU on every verify call.
 */
export const OTP_HASH_COST = 6;

/**
 * Alphanumeric OTP character set (digits + uppercase letters)
 */
export const ALPHANUMERIC_OTP_CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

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
  generateOtp(length: number = DEFAULT_OTP_LENGTH): string {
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
      | OtpType.EMAIL_VERIFICATION
      | OtpType.LOGIN
      | OtpType.PASSWORD_RESET
      | OtpType.INVITATION = OtpType.EMAIL_VERIFICATION,
  ): string {
    const timestamp = Date.now().toString(36);
    const random = randomInt(0, 0xffffff).toString(36).padStart(6, "0");

    this.logger.debug(`Generated OTP reference of type ${type}`, { type });
    return `otp_${type.toLowerCase()}_${timestamp}_${random}`;
  }

  /**
   * Generate alphanumeric OTP (letters + numbers)
   */
  generateAlphanumericOtp(length: number = DEFAULT_OTP_LENGTH): string {
    let result = "";
    for (let i = 0; i < length; i++) {
      result += ALPHANUMERIC_OTP_CHARSET.charAt(
        randomInt(0, ALPHANUMERIC_OTP_CHARSET.length),
      );
    }
    return result;
  }

  /**
   * Hash an OTP code before it is persisted to the database.
   * Returns the bcrypt hash so the plaintext is never stored at rest.
   */
  async hashOtp(code: string): Promise<string> {
    return hash(code, OTP_HASH_COST);
  }

  /**
   * Verify a submitted OTP code against a stored value.
   * Supports both hashed values (current) and legacy plaintext values
   * so existing pending OTPs continue to work during migration.
   */
  async verifyOtp(code: string, stored: string): Promise<boolean> {
    if (!code || !stored) return false;
    if (this.isOtpHash(stored)) {
      return compare(code, stored);
    }
    return code === stored;
  }

  /**
   * Detect whether a stored OTP value is a bcrypt hash or legacy plaintext.
   * Bcrypt hashes follow the format $2(a|b|y)$<cost>$<22-char salt><31-char hash>.
   */
  private isOtpHash(stored: string): boolean {
    return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(stored);
  }
}
