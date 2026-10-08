import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { StructuredLogger } from "@/common/logging/structured-logger";

const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * TurnstileService
 * Verifies Cloudflare Turnstile tokens issued in the browser against
 * Cloudflare's siteverify endpoint. When Turnstile is not configured
 * (`turnstile.enabled === false`), verification is skipped entirely so
 * local/dev/test environments and server-to-server callers pass through.
 */
@Injectable()
export class TurnstileService {
  private readonly logger = new StructuredLogger(TurnstileService.name);

  private readonly secretKey: string;
  private readonly enabled: boolean;
  private readonly hostnames: string[];
  private readonly expectedAction: string;

  constructor(private readonly configService: ConfigService) {
    this.secretKey = this.configService.get<string>("turnstile.secret_key", "");
    this.enabled =
      this.configService.get<boolean>("turnstile.enabled", false) &&
      !!this.secretKey;
    this.hostnames = this.configService.get<string[]>(
      "turnstile.hostnames",
      [],
    );
    this.expectedAction = this.configService.get<string>(
      "turnstile.action",
      "",
    );
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Verify a turnstile token. Returns true when disabled or when Cloudflare
   * confirms the token (and, when configured, the hostname/action match);
   * false on any failure.
   */
  async verifyToken(token: string, remoteIp?: string): Promise<boolean> {
    if (!this.enabled) return true;
    if (
      typeof token !== "string" ||
      token.length === 0 ||
      token.length > 2048
    ) {
      this.logger.warn("Turnstile token rejected: invalid length");
      return false;
    }

    try {
      const body = new URLSearchParams({
        secret: this.secretKey,
        response: token,
      });
      if (remoteIp) body.set("remoteip", remoteIp);

      // 10s hard timeout so a slow upstream never stalls the request path.
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);

      let res: Response;
      try {
        res = await fetch(SITEVERIFY_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString(),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!res.ok) {
        this.logger.error(
          "Turnstile siteverify request failed",
          new Error(`HTTP ${res.status}`),
        );
        return false;
      }

      const data = (await res.json()) as {
        success?: boolean;
        hostname?: string;
        action?: string;
      };
      if (data.success !== true) return false;

      // Allowed-hostname allowlist (deployment-specific frontends). Skipped
      // when unset so misconfiguration never hard-blocks traffic.
      if (this.hostnames.length > 0) {
        const host = (data.hostname || "").toLowerCase();
        if (!this.hostnames.includes(host)) {
          this.logger.warn(`Turnstile hostname mismatch: "${host}"`);
          return false;
        }
      }

      // Optional per-surface action match (`data-action` on the widget).
      if (this.expectedAction && data.action !== this.expectedAction) {
        this.logger.warn(`Turnstile action mismatch: "${data.action}"`);
        return false;
      }

      return true;
    } catch (error) {
      this.logger.error("Turnstile siteverify request errored", error);
      return false;
    }
  }
}
