import { Injectable } from "@nestjs/common";
import { randomInt } from "crypto";
import { StructuredLogger } from "../logging/structured-logger";

/**
 * Unambiguous referral code alphabet
 * Excludes visually-confusing characters (0/O/1/I)
 */
export const REFERRAL_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Default referral code configuration
 */
export const DEFAULT_REFERRAL_CODE_LENGTH = 8;

/**
 * Referral Code Utils
 * Generate secure, unambiguous referral codes for tracking referrals
 */
@Injectable()
export class ReferralUtil {
  private readonly logger = new StructuredLogger(ReferralUtil.name);

  /**
   * Generate a random referral code of the given length
   */
  generateCode(length: number = DEFAULT_REFERRAL_CODE_LENGTH): string {
    let code = "";
    for (let i = 0; i < length; i++) {
      code += this.getRandomChar(REFERRAL_CODE_ALPHABET);
    }

    this.logger.debug(`Generated referral code of length ${length}`, {
      length,
      alphabet_length: REFERRAL_CODE_ALPHABET.length,
    });

    return code;
  }

  /**
   * Get a random character from a string
   */
  private getRandomChar(chars: string): string {
    return chars.charAt(randomInt(0, chars.length));
  }
}
