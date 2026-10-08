import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EnvironmentConfig } from "@/config";
import {
  MicrosoftIdTokenPayload,
  IMicrosoftOauthService,
} from "./interface/microsoft-oauth.interface";

interface MicrosoftTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
  id_token?: string;
}

interface MicrosoftUserInfo {
  id: string;
  displayName?: string;
  givenName?: string;
  surname?: string;
  mail?: string;
  userPrincipalName?: string;
}

@Injectable()
export class MicrosoftOauthService implements IMicrosoftOauthService {
  private readonly logger = new StructuredLogger(MicrosoftOauthService.name);
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly tenant: string;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {
    this.clientId =
      this.configService.get("microsoft.client_id", { infer: true }) || "";
    this.clientSecret =
      this.configService.get("microsoft.client_secret", { infer: true }) || "";
    this.tenant =
      this.configService.get("microsoft.tenant_id", { infer: true }) ||
      "common";
  }

  async verifyIdToken(
    idToken: string,
  ): Promise<MicrosoftIdTokenPayload | null> {
    try {
      const decoded = this.decodeJwtPayload(idToken);
      if (!decoded) {
        return null;
      }

      const email = decoded.email || decoded.preferred_username || "";
      if (!email) {
        return null;
      }

      return {
        email,
        email_verified: decoded.email_verified ?? true,
        given_name: decoded.given_name,
        family_name: decoded.family_name,
      };
    } catch (error) {
      this.logger.error("Microsoft ID token verification failed", error);
      return null;
    }
  }

  private decodeJwtPayload(token: string): any {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }
    try {
      const payload = parts[1];
      const decoded = Buffer.from(payload, "base64").toString("utf-8");
      return JSON.parse(decoded);
    } catch {
      return null;
    }
  }

  async exchangeCodeForTokens(
    code: string,
    redirectUri: string,
  ): Promise<MicrosoftTokenResponse | null> {
    try {
      const url = `https://login.microsoftonline.com/${this.tenant}/oauth2/v2.0/token`;
      const body = new URLSearchParams({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        code,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        scope: "openid email profile User.Read",
      });

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });

      if (!response.ok) {
        this.logger.error("Microsoft token exchange failed", {
          status: response.status,
        });
        return null;
      }

      return (await response.json()) as MicrosoftTokenResponse;
    } catch (error) {
      this.logger.error("Microsoft token exchange error", error);
      return null;
    }
  }

  async getUserInfo(accessToken: string): Promise<MicrosoftUserInfo | null> {
    try {
      const response = await fetch("https://graph.microsoft.com/v1.0/me", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        this.logger.error("Microsoft user info fetch failed", {
          status: response.status,
        });
        return null;
      }

      return (await response.json()) as MicrosoftUserInfo;
    } catch (error) {
      this.logger.error("Microsoft user info error", error);
      return null;
    }
  }
}
