import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, randomBytes } from "crypto";
import { OAuth2Client } from "google-auth-library";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EnvironmentConfig } from "@/config";
import { EncryptionUtil } from "@/common/utils/encryption.utils";
import { GoogleGmailTokenRepository } from "@/infrastructure/database/google-gmail/google-gmail-token.repository";
import {
  GmailAttachment,
  GmailAttachmentResult,
  GmailLabel,
  GmailMessageDetail,
  GmailMessagePart,
  GmailMessageSummary,
  GmailRawMessage,
  GetGmailThreadResult,
  GoogleGmailConnection,
  IGoogleGmailService,
  ListGmailMessagesInput,
  ListGmailMessagesResult,
  ModifyGmailMessageInput,
  SendGmailMessageInput,
  SendGmailMessageResult,
} from "./interface/google-gmail.interface";

const GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1";

/**
 * GoogleGmailService
 * Enterprise-tier per-user Gmail OAuth and read access. Generates consent URLs,
 * exchanges the authorization code, stores tokens encrypted at rest, refreshes
 * access tokens when expired, and wraps the Gmail REST API (messages + labels).
 */
@Injectable()
export class GoogleGmailService implements IGoogleGmailService {
  private readonly logger = new StructuredLogger(GoogleGmailService.name);
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;
  private readonly scopes: string[];
  private readonly stateKey: string;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
    private readonly tokenRepo: GoogleGmailTokenRepository,
    private readonly encryptionUtil: EncryptionUtil,
  ) {
    this.clientId =
      this.configService.get("google.client_id", {
        infer: true,
      }) || "";
    this.clientSecret =
      this.configService.get("google.client_secret", {
        infer: true,
      }) || "";
    this.redirectUri =
      this.configService.get("google.gmail_callback_url", {
        infer: true,
      }) || "";
    this.scopes = this.configService.get("google.gmail_scopes", {
      infer: true,
    }) || ["https://www.googleapis.com/auth/gmail.modify", "openid", "email"];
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
    if (!entity) {
      return { connected: false };
    }
    return {
      connected: true,
      googleEmail: entity.google_email,
      scopes: entity.scopes,
    };
  }

  async disconnect(userId: string): Promise<void> {
    await this.tokenRepo.deleteByUserId(userId);
  }

  async getAccessToken(userId: string): Promise<string> {
    const entity = await this.tokenRepo.findByUserId(userId);
    if (!entity) {
      throw new Error("Gmail is not connected");
    }
    let accessToken = this.encryptionUtil.decrypt(entity.access_token_enc);
    if (entity.refresh_token_enc) {
      const expiresAt = entity.expires_at?.getTime();
      const expired = !expiresAt || expiresAt - Date.now() < 5 * 60 * 1000;
      if (expired) {
        const client = this.buildOAuthClient();
        client.setCredentials({
          refresh_token: this.encryptionUtil.decrypt(entity.refresh_token_enc),
        });
        const { credentials, res } = await client.refreshAccessToken();
        const token = credentials.access_token ?? "";
        const expiryDate = Number(res?.data?.expiry_date) || 0;
        await this.tokenRepo.upsertForUser(userId, {
          googleEmail: entity.google_email,
          accessTokenEnc: this.encryptionUtil.encrypt(token),
          refreshTokenEnc: entity.refresh_token_enc,
          expiresAt: expiryDate ? new Date(expiryDate) : undefined,
          scopes: entity.scopes,
        });
        accessToken = token;
      }
    }
    return accessToken;
  }

  async listMessages(
    input: ListGmailMessagesInput,
  ): Promise<ListGmailMessagesResult> {
    const accessToken = await this.getAccessToken(input.userId);
    const params = new URLSearchParams();
    if (input.query) params.set("q", input.query);
    if (input.maxResults) params.set("maxResults", String(input.maxResults));
    if (input.pageToken) params.set("pageToken", input.pageToken);
    if (input.labelIds?.length) {
      input.labelIds.forEach(id => params.append("labelIds", id));
    }
    const qs = params.toString();

    const res = await fetch(
      `${GMAIL_API_BASE}/users/me/messages${qs ? `?${qs}` : ""}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Gmail list messages failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Gmail API error: ${res.status}`);
    }
    const data = await res.json();
    const messages: GmailMessageSummary[] = await Promise.all(
      (data.messages ?? []).map((m: { id: string; threadId: string }) =>
        this.getMessage(input.userId, m.id, true),
      ),
    );
    return {
      messages,
      nextPageToken: data.nextPageToken,
      resultSizeEstimate: data.resultSizeEstimate ?? messages.length,
    };
  }

  async getMessage(
    userId: string,
    messageId: string,
    summary = false,
  ): Promise<GmailMessageDetail> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(
      `${GMAIL_API_BASE}/users/me/messages/${encodeURIComponent(
        messageId,
      )}?format=full`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Gmail get message failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Gmail API error: ${res.status}`);
    }
    const data = (await res.json()) as GmailRawMessage;
    return this.parseMessage(data, summary);
  }

  async listLabels(userId: string): Promise<GmailLabel[]> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(`${GMAIL_API_BASE}/users/me/labels`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Gmail list labels failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Gmail API error: ${res.status}`);
    }
    const data = await res.json();
    return (data.labels ?? []) as GmailLabel[];
  }

  async getThread(
    userId: string,
    threadId: string,
  ): Promise<GetGmailThreadResult> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(
      `${GMAIL_API_BASE}/users/me/threads/${encodeURIComponent(
        threadId,
      )}?format=full`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Gmail get thread failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Gmail API error: ${res.status}`);
    }
    const data = (await res.json()) as {
      id?: string;
      snippet?: string;
      messages?: GmailRawMessage[];
    };
    return {
      id: data.id ?? threadId,
      snippet: data.snippet ?? "",
      messages: (data.messages ?? []).map(m => this.parseMessage(m, false)),
    };
  }

  async sendMessage(
    input: SendGmailMessageInput,
  ): Promise<SendGmailMessageResult> {
    const accessToken = await this.getAccessToken(input.userId);
    const raw = this.buildRawMessage(input);
    const res = await fetch(`${GMAIL_API_BASE}/users/me/messages/send`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        raw,
        ...(input.threadId ? { threadId: input.threadId } : {}),
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Gmail send message failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Gmail API error: ${res.status}`);
    }
    const data = (await res.json()) as {
      id?: string;
      threadId?: string;
      labelIds?: string[];
    };
    return {
      id: data.id ?? "",
      threadId: data.threadId ?? input.threadId ?? "",
      labelIds: data.labelIds,
    };
  }

  async modifyMessage(
    input: ModifyGmailMessageInput,
  ): Promise<GmailMessageDetail> {
    const accessToken = await this.getAccessToken(input.userId);
    const res = await fetch(
      `${GMAIL_API_BASE}/users/me/messages/${encodeURIComponent(
        input.messageId,
      )}/modify`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          addLabelIds: input.addLabelIds ?? [],
          removeLabelIds: input.removeLabelIds ?? [],
        }),
      },
    );
    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Gmail modify message failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Gmail API error: ${res.status}`);
    }
    return this.getMessage(input.userId, input.messageId);
  }

  async getAttachment(
    userId: string,
    messageId: string,
    attachmentId: string,
  ): Promise<GmailAttachmentResult> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(
      `${GMAIL_API_BASE}/users/me/messages/${encodeURIComponent(
        messageId,
      )}/attachments/${encodeURIComponent(attachmentId)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Gmail get attachment failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Gmail API error: ${res.status}`);
    }
    const data = (await res.json()) as { data?: string; size?: number };
    const message = await this.getMessage(userId, messageId, true);
    const attachment = message.attachments?.find(
      a => a.attachmentId === attachmentId,
    );

    return {
      filename: attachment?.filename ?? "attachment",
      mimeType: attachment?.mimeType ?? "application/octet-stream",
      size: data.size ?? attachment?.size ?? 0,
      data: data.data ?? "",
    };
  }

  private buildRawMessage(input: SendGmailMessageInput): string {
    const headers = [
      `To: ${input.to}`,
      input.cc ? `Cc: ${input.cc}` : "",
      input.bcc ? `Bcc: ${input.bcc}` : "",
      `Subject: ${this.encodeHeader(input.subject)}`,
      input.inReplyTo ? `In-Reply-To: ${input.inReplyTo}` : "",
      input.references ? `References: ${input.references}` : "",
      "MIME-Version: 1.0",
      `Content-Type: text/${input.html ? "html" : "plain"}; charset="UTF-8"`,
      "Content-Transfer-Encoding: base64",
    ].filter(Boolean);

    const body = Buffer.from(input.body ?? "", "utf-8").toString("base64");
    const message = `${headers.join("\r\n")}\r\n\r\n${body}`;
    return Buffer.from(message).toString("base64url");
  }

  private encodeHeader(value: string): string {
    if (/^[\x20-\x7E]*$/.test(value)) return value;
    return `=?UTF-8?B?${Buffer.from(value, "utf-8").toString("base64")}?=`;
  }

  private parseMessage(
    data: GmailRawMessage,
    summary: boolean,
  ): GmailMessageDetail {
    const headers = data.payload?.headers ?? [];
    const header = (name: string): string => {
      const found = headers.find(
        h => h.name.toLowerCase() === name.toLowerCase(),
      );
      return found?.value ?? "";
    };

    const body = this.decodeBody(data.payload);
    const attachments = this.collectAttachments(data.payload);

    return {
      id: data.id ?? "",
      threadId: data.threadId ?? "",
      subject: header("Subject"),
      from: header("From"),
      to: header("To"),
      date: header("Date"),
      snippet: data.snippet ?? "",
      labelIds: data.labelIds,
      hasAttachment: attachments.length > 0,
      headers: summary ? undefined : headers,
      body,
      ...(summary
        ? {}
        : {
            cc: header("Cc"),
            htmlBody: this.decodeHtml(data.payload),
            attachments,
          }),
    };
  }

  private decodeBody(payload?: GmailMessagePart): string {
    if (!payload) return "";
    if (payload.mimeType === "text/plain" && payload.body?.data) {
      return Buffer.from(payload.body.data, "base64url").toString("utf-8");
    }
    if (payload.parts?.length) {
      const textPart = payload.parts.find(
        p =>
          p.mimeType === "text/plain" ||
          p.parts?.some(pp => pp.mimeType === "text/plain"),
      );
      if (textPart) {
        return this.decodeBody(textPart);
      }
      return payload.parts
        .map(p => this.decodeBody(p))
        .filter(Boolean)
        .join("\n\n");
    }
    if (payload.mimeType === "text/html" && payload.body?.data) {
      return this.stripHtml(
        Buffer.from(payload.body.data, "base64url").toString("utf-8"),
      );
    }
    return "";
  }

  private decodeHtml(payload?: GmailMessagePart): string {
    if (!payload) return "";
    if (payload.mimeType === "text/html" && payload.body?.data) {
      return Buffer.from(payload.body.data, "base64url").toString("utf-8");
    }
    if (payload.parts?.length) {
      for (const part of payload.parts) {
        const html = this.decodeHtml(part);
        if (html) return html;
      }
    }
    return "";
  }

  private collectAttachments(payload?: GmailMessagePart): GmailAttachment[] {
    const attachments: GmailAttachment[] = [];
    const walk = (part?: GmailMessagePart): void => {
      if (!part) return;
      if (part.filename && part.body?.attachmentId) {
        attachments.push({
          filename: part.filename,
          size: part.body.size ?? 0,
          mimeType: part.mimeType,
          attachmentId: part.body.attachmentId,
        });
      }
      part.parts?.forEach(walk);
    };
    walk(payload);
    return attachments;
  }

  private stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  generateState(userId: string): string {
    const nonce = randomBytes(8).toString("hex");
    const signature = this.signState(`${userId}.${nonce}`);
    return `${userId}.${nonce}.${signature}`;
  }

  verifyState(state: string): string | null {
    const [userId, nonce, signature] = state.split(".");
    if (!userId || !nonce || !signature) return null;
    if (
      !this.constantTimeEqual(signature, this.signState(`${userId}.${nonce}`))
    ) {
      return null;
    }
    return userId;
  }

  private signState(value: string): string {
    return createHmac("sha256", this.stateKey)
      .update(value)
      .digest("base64url");
  }

  private constantTimeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }
}
