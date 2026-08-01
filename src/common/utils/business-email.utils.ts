import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "../logging/structured-logger";

/**
 * Free email provider domains commonly used for personal accounts.
 * Emails hosted on these domains are not considered business emails.
 */
export const FREE_EMAIL_DOMAINS: readonly string[] = [
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.uk",
  "yahoo.co.in",
  "ymail.com",
  "hotmail.com",
  "hotmail.co.uk",
  "hotmail.fr",
  "outlook.com",
  "outlook.co.uk",
  "live.com",
  "live.co.uk",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "protonmail.com",
  "proton.me",
  "mail.com",
  "zoho.com",
  "yandex.com",
  "gmx.com",
  "gmx.co.uk",
  "fastmail.com",
  "tutanota.com",
  "mailinator.com",
];

/**
 * Lowercased set of free email domains for O(1) lookups.
 */
export const FREE_EMAIL_DOMAIN_SET: ReadonlySet<string> = new Set(
  FREE_EMAIL_DOMAINS.map(domain => domain.toLowerCase()),
);

/**
 * Business Email Utils
 * Determines whether an email address belongs to a business domain.
 * A domain is treated as business when it is not a known free provider,
 * including subdomains of free providers (e.g. sales.gmail.com).
 */
@Injectable()
export class BusinessEmailUtil {
  private readonly logger = new StructuredLogger(BusinessEmailUtil.name);

  /**
   * Extract the lowercase domain from an email address.
   * Returns null for malformed addresses.
   */
  extractDomain(email: string): string | null {
    if (!email) return null;
    const atIndex = email.lastIndexOf("@");
    if (atIndex <= 0 || atIndex === email.length - 1) return null;
    const domain = email
      .slice(atIndex + 1)
      .trim()
      .toLowerCase();
    return domain || null;
  }

  /**
   * Returns true when the email is hosted on a business (non-free) domain.
   */
  isBusinessEmail(email: string): boolean {
    const domain = this.extractDomain(email);
    if (!domain) return false;

    const isFree = FREE_EMAIL_DOMAIN_SET.has(domain);
    if (isFree) {
      this.logger.debug("Email flagged as non-business", { domain });
      return false;
    }

    const isFreeSubdomain = FREE_EMAIL_DOMAINS.some(
      freeDomain =>
        domain.length > freeDomain.length && domain.endsWith(`.${freeDomain}`),
    );
    if (isFreeSubdomain) {
      this.logger.debug("Email flagged as non-business", { domain });
      return false;
    }

    return true;
  }
}
