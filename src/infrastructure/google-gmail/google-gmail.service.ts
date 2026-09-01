import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, randomBytes } from "crypto";
import { OAuth2Client } from "google-auth-library";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EnvironmentConfig } from "@/config";
import { EncryptionUtil } from "@/common/utils/encryption.utils";
import { GoogleGmailTokenRepository } from "@/infrastructure/database/google-gmail/google-gmail-token.repository";
import {
  GoogleGmailConnection,
  GmailMessageSummary,
  GmailMessageDetails,
  IGoogleGmailService,
} from "./interface/google-gmail.interface";

const GMAIL_API_BASE = "https://www.googleapis.com/gmail/v1";

@Injectable()
export class GoogleGmailService implements IGoogleGmailService {
  private readonly logger = new StructuredLogger(GoogleGmailService.name);
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;
  private readonly scopes: string[];
  private readonly stateKey: string;
  private readonly encryptionUtil: EncryptionUtil;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
    private readonly tokenRepo: GoogleGmailTokenRepository,
  ) {
    this.clientId =
      this.configService.get("google.client_id", { infer: true }) || "";
    this.clientSecret =
      this.configService.get("google.client_secret", { infer: true }) || "";
    this.redirectUri =
      this.configService.get("google.callback_url", { infer: true }) || "";
    this.scopes = this.configService.get("google.gmail_scopes", {
      infer: true,
    }) || ["https://www.googleapis.com/auth/gmail.readonly"];
    this.encryptionUtil = new EncryptionUtil(configService);
    this.stateKey =
      this.configService.get("jwt.secret", { infer: true }) ||
      "google-state-key";
  }

  private buildOAuthClient(accessToken?: string): OAuth2Client {
    const client = new OAuth2Client({
      clientId: this.clientId,
      clientSecret: this.clientSecret,
      redirectUri: this.redirectUri,
    });
    if (accessToken) {
      client.setCredentials({ access_token: accessToken });
    }
    return client;
  }

  generateAuthUrl(userId: string): string {
    return this.buildOAuthClient().generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: this.scopes,
      state: this.generateState(userId),
    });
  }

  async exchangeCode(code: string): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiryDate?: number;
    email?: string;
  }> {
    const client = this.buildOAuthClient();
    const { tokens } = await client.getToken(code);
    let email: string | undefined;
    if (tokens.id_token) {
      const ticket = await this.buildOAuthClient().verifyIdToken({
        idToken: tokens.id_token,
        audience: this.clientId,
      });
      email = ticket.getPayload()?.email;
    }
    return {
      accessToken: tokens.access_token ?? "",
      refreshToken: tokens.refresh_token,
      expiryDate: tokens.expiry_date,
      email,
    };
  }

  async saveTokensForUser(
    userId: string,
    data: {
      accessToken: string;
      refreshToken?: string;
      expiryDate?: number;
      email?: string;
    },
  ): Promise<void> {
    await this.tokenRepo.upsertForUser(userId, {
      googleEmail: data.email,
      accessTokenEnc: this.encryptionUtil.encrypt(data.accessToken),
      refreshTokenEnc: data.refreshToken
        ? this.encryptionUtil.encrypt(data.refreshToken)
        : undefined,
      expiresAt: data.expiryDate ? new Date(data.expiryDate) : undefined,
      scopes: this.scopes,
    });
  }

  async getConnection(userId: string): Promise<GoogleGmailConnection> {
    const entity = await this.tokenRepo.findByUserId(userId);
    if (!entity) return { connected: false };
    return {
      connected: true,
      googleEmail: entity.googleEmail,
      scopes: entity.scopes,
    };
  }

  async disconnect(userId: string): Promise<void> {
    await this.tokenRepo.deleteByUserId(userId);
  }

  async getAccessToken(userId: string): Promise<string> {
    const entity = await this.tokenRepo.findByUserId(userId);
    if (!entity) throw new Error("Google Gmail is not connected");
    let accessToken = this.encryptionUtil.decrypt(entity.accessTokenEnc);
    if (entity.refreshTokenEnc) {
      const expiresAt = entity.expiresAt?.getTime();
      const expired = !expiresAt || expiresAt - Date.now() < 5 * 60 * 1000;
      if (expired) {
        const client = this.buildOAuthClient();
        client.setCredentials({
          refresh_token: this.encryptionUtil.decrypt(entity.refreshTokenEnc),
        });
        const { credentials, res } = await client.refreshAccessToken();
        const token = credentials.access_token ?? "";
        const expiryDate = Number(res?.data?.expiry_date) || 0;
        await this.tokenRepo.upsertForUser(userId, {
          googleEmail: entity.googleEmail,
          accessTokenEnc: this.encryptionUtil.encrypt(token),
          refreshTokenEnc: entity.refreshTokenEnc,
          expiresAt: expiryDate ? new Date(expiryDate) : undefined,
          scopes: entity.scopes,
        });
        accessToken = token;
      }
    }
    return accessToken;
  }

  async listMessages(
    userId: string,
    query: string,
    maxResults = 10,
  ): Promise<GmailMessageSummary[]> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(
      `${GMAIL_API_BASE}/users/me/messages?query=${encodeURIComponent(
        query,
      )}&maxResults=${maxResults}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (!res.ok) throw new Error(`Gmail API error: ${res.status}`);
    const data = await res.json();
    return (
      data.messages?.map(
        (msg: {
          id: string;
          threadId: string;
          snippet: string;
          payload: any;
        }) => {
          const headers = msg.payload?.headers || [];
          const getHeader = (name: string) =>
            headers.find(
              (h: { name: string; value: string }) => h.name === name,
            )?.value;
          return {
            id: msg.id,
            threadId: msg.threadId,
            snippet: msg.snippet,
            subject: getHeader("Subject") || "",
            from: getHeader("From") || "",
            date: getHeader("Date") || "",
            hasAttachment: !!msg.payload?.body?.attachmentId,
          };
        },
      ) || []
    );
  }

  async getMessageDetails(
    userId: string,
    messageId: string,
  ): Promise<GmailMessageDetails> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(
      `https://www.googleapis.com/gmail/v1/users/me/messages/${messageId}?format=full`,
      { method: "GET", headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!res.ok) throw new Error(`Gmail API error: ${res.status}`);
    const data = await res.json();
    const payload = data.payload || {};
    const headers = payload.headers || [];
    const getHeader = (name: string) =>
      headers.find((h: { name: string; value: string }) => h.name === name)
        ?.value;
    let body = "",
      htmlBody = "";
    const attachments: any[] = [];
    if (payload.parts) {
      for (const part of payload.parts) {
        const mimeType = part.mimeType || "";
        if (mimeType === "text/plain") body = this.decodePart(part.body?.data);
        else if (mimeType === "text/html")
          htmlBody = this.decodePart(part.body?.data);
        else if (
          mimeType.startsWith("image/") ||
          mimeType.startsWith("application/")
        ) {
          attachments.push({
            filename: part.filename,
            size: part.size || 0,
            attachmentId: part.body?.attachmentId || "",
          });
        }
      }
    } else {
      body = this.decodePart(payload.body?.data);
      htmlBody = this.decodePart(payload.body?.data);
    }
    return {
      id: data.id,
      threadId: data.threadId,
      subject: getHeader("Subject") || "",
      from: getHeader("From") || "",
      date: getHeader("Date") || "",
      body,
      htmlBody,
      attachments,
    };
  }

  private decodePart(data?: string): string {
    if (!data) return "";
    try {
      return Buffer.from(
        data.replace(/-/g, "+").replace(/_/g, "/"),
        "base64",
      ).toString("utf8");
    } catch {
      return "";
    }
  }

  generateState(userId: string): string {
    const nonce = randomBytes(8).toString("hex");
    return `${userId}.${nonce}.${createHmac("sha256", this.stateKey).update(`${userId}.${nonce}`).digest("base64url")}`;
  }

  verifyState(state: string): string | null {
    const [userId, nonce, sig] = state.split(".");
    if (!userId || !nonce || !sig) return null;
    const expected = createHmac("sha256", this.stateKey)
      .update(`${userId}.${nonce}`)
      .digest("base64url");
    return sig === expected ? userId : null;
  }
}
