import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { EnvironmentConfig } from "@/config";
import { EncryptionUtil } from "@/common/utils/encryption.utils";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { OutlookTokenRepository } from "@/infrastructure/database/outlook/outlook-token.repository";
import {
  IOutlookService,
  OutlookMessage,
  OutlookThread,
  OutlookSendInput,
  OutlookSendResult,
  OutlookAttachment,
  ListOutlookMessagesInput,
  ListOutlookMessagesResult,
} from "./interface/microsoft-outlook.interface";

const GRAPH_API_BASE = "https://graph.microsoft.com/v1.0";

@Injectable()
export class MicrosoftOutlookService implements IOutlookService {
  private readonly logger = new StructuredLogger(MicrosoftOutlookService.name);
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly tenant: string;
  private readonly redirectUri: string;
  private readonly scopes: string[];
  private readonly stateKey: string;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
    private readonly tokenRepo: OutlookTokenRepository,
    private readonly encryptionUtil: EncryptionUtil,
  ) {
    this.clientId =
      this.configService.get("microsoft.client_id", { infer: true }) || "";
    this.clientSecret =
      this.configService.get("microsoft.client_secret", { infer: true }) || "";
    this.tenant =
      this.configService.get("microsoft.tenant_id", { infer: true }) ||
      "common";
    this.redirectUri =
      this.configService.get("microsoft.outlook_callback_url", {
        infer: true,
      }) || "";
    this.scopes = this.configService.get("microsoft.outlook_scopes", {
      infer: true,
    }) || [
      "https://graph.microsoft.com/Mail.Read",
      "https://graph.microsoft.com/Mail.Send",
      "https://graph.microsoft.com/Mail.ReadWrite",
      "offline_access",
      "openid",
      "email",
      "profile",
      "User.Read",
    ];
    this.stateKey =
      this.configService.get("jwt.secret", { infer: true }) ||
      "outlook-state-key";
  }

  generateAuthUrl(userId: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      response_type: "code",
      redirect_uri: this.redirectUri,
      response_mode: "query",
      scope: this.scopes.join(" "),
      state: this.generateState(userId),
    });
    return `https://login.microsoftonline.com/${this.tenant}/oauth2/v2.0/authorize?${params}`;
  }

  async exchangeCode(code: string): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiryDate?: number;
    email?: string;
  }> {
    const url = `https://login.microsoftonline.com/${this.tenant}/oauth2/v2.0/token`;
    const body = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      code,
      redirect_uri: this.redirectUri,
      grant_type: "authorization_code",
    });

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      this.logger.error("Outlook token exchange failed", null, {
        status: response.status,
        body: errorBody,
      });
      throw new Error(`Outlook token exchange failed: ${response.status}`);
    }

    const tokens = (await response.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
      id_token?: string;
    };

    let email: string | undefined;
    if (tokens.id_token) {
      email = await this.getEmailFromIdToken(tokens.id_token);
    }

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiryDate: Date.now() + tokens.expires_in * 1000,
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
      outlookEmail: data.email,
      accessTokenEnc: this.encryptionUtil.encrypt(data.accessToken),
      refreshTokenEnc: data.refreshToken
        ? this.encryptionUtil.encrypt(data.refreshToken)
        : undefined,
      expiresAt: data.expiryDate ? new Date(data.expiryDate) : undefined,
      scopes: this.scopes,
    });
  }

  async getConnection(userId: string): Promise<{
    connected: boolean;
    outlookEmail?: string;
    scopes?: string[];
  }> {
    const entity = await this.tokenRepo.findByUserId(userId);
    if (!entity) {
      return { connected: false };
    }
    return {
      connected: true,
      outlookEmail: entity.outlook_email,
      scopes: entity.scopes,
    };
  }

  async disconnect(userId: string): Promise<void> {
    await this.tokenRepo.deleteByUserId(userId);
  }

  async getAccessToken(userId: string): Promise<string> {
    const entity = await this.tokenRepo.findByUserId(userId);
    if (!entity) {
      throw new Error("Outlook is not connected");
    }
    let accessToken = this.encryptionUtil.decrypt(entity.access_token_enc);
    if (entity.refresh_token_enc) {
      const expiresAt = entity.expires_at?.getTime();
      const expired = !expiresAt || expiresAt - Date.now() < 5 * 60 * 1000;
      if (expired) {
        const refreshed = await this.refreshAccessToken(
          this.encryptionUtil.decrypt(entity.refresh_token_enc),
        );
        await this.tokenRepo.upsertForUser(userId, {
          outlookEmail: entity.outlook_email,
          accessTokenEnc: this.encryptionUtil.encrypt(refreshed.accessToken),
          refreshTokenEnc: refreshed.refreshToken
            ? this.encryptionUtil.encrypt(refreshed.refreshToken)
            : entity.refresh_token_enc,
          expiresAt: refreshed.expiryDate
            ? new Date(refreshed.expiryDate)
            : undefined,
          scopes: entity.scopes,
        });
        accessToken = refreshed.accessToken;
      }
    }
    return accessToken;
  }

  private async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiryDate?: number;
  }> {
    const url = `https://login.microsoftonline.com/${this.tenant}/oauth2/v2.0/token`;
    const body = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    });

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      this.logger.error("Outlook token refresh failed", null, {
        status: response.status,
        body: errorBody,
      });
      throw new Error(`Outlook token refresh failed: ${response.status}`);
    }

    const tokens = (await response.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
    };

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiryDate: Date.now() + tokens.expires_in * 1000,
    };
  }

  async listMessages(
    input: ListOutlookMessagesInput,
  ): Promise<ListOutlookMessagesResult> {
    const accessToken = await this.getAccessToken(input.userId);
    const params = new URLSearchParams();
    if (input.query) params.set("$search", `"${input.query}"`);
    if (input.maxResults) params.set("$top", String(input.maxResults));
    if (input.pageToken) params.set("$skiptoken", input.pageToken);
    if (input.folderId)
      params.set("$filter", `parentFolderId eq '${input.folderId}'`);

    const qs = params.toString();
    const url = `${GRAPH_API_BASE}/me/messages${qs ? `?${qs}` : ""}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Outlook list messages failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Outlook API error: ${res.status}`);
    }

    const data = (await res.json()) as {
      value: Array<{
        id: string;
        subject: string;
        from: { emailAddress: { address: string; name?: string } };
        toRecipients: Array<{
          emailAddress: { address: string; name?: string };
        }>;
        ccRecipients?: Array<{
          emailAddress: { address: string; name?: string };
        }>;
        receivedDateTime: string;
        bodyPreview: string;
        body: { content: string; contentType: string };
        hasAttachments: boolean;
        conversationId: string;
        internetMessageId?: string;
      }>;
      "@odata.nextLink"?: string;
      "@odata.count"?: number;
    };

    const messages: OutlookMessage[] = data.value.map(m => ({
      id: m.id,
      subject: m.subject,
      from: m.from?.emailAddress?.address ?? "",
      to: m.toRecipients?.map(r => r.emailAddress?.address).join(", ") ?? "",
      cc: m.ccRecipients?.map(r => r.emailAddress?.address).join(", "),
      date: m.receivedDateTime,
      snippet: m.bodyPreview,
      body: m.body?.content ?? "",
      htmlBody: m.body?.contentType === "html" ? m.body?.content : undefined,
      hasAttachment: m.hasAttachments,
      threadId: m.conversationId,
    }));

    const nextPageToken = data["@odata.nextLink"]
      ? (new URL(data["@odata.nextLink"]).searchParams.get("$skiptoken") ??
        undefined)
      : undefined;

    return {
      messages,
      nextPageToken,
      resultSizeEstimate: data["@odata.count"] ?? messages.length,
    };
  }

  async getMessage(userId: string, messageId: string): Promise<OutlookMessage> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(
      `${GRAPH_API_BASE}/me/messages/${encodeURIComponent(messageId)}?$expand=attachments($select=id,name,size,contentType)`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Outlook get message failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Outlook API error: ${res.status}`);
    }

    const m = (await res.json()) as {
      id: string;
      subject: string;
      from: { emailAddress: { address: string; name?: string } };
      toRecipients: Array<{ emailAddress: { address: string; name?: string } }>;
      ccRecipients?: Array<{
        emailAddress: { address: string; name?: string };
      }>;
      receivedDateTime: string;
      bodyPreview: string;
      body: { content: string; contentType: string };
      hasAttachments: boolean;
      conversationId: string;
      internetMessageId?: string;
      attachments?: Array<{
        id: string;
        name: string;
        size: number;
        contentType?: string;
      }>;
    };

    return {
      id: m.id,
      subject: m.subject,
      from: m.from?.emailAddress?.address ?? "",
      to: m.toRecipients?.map(r => r.emailAddress?.address).join(", ") ?? "",
      cc: m.ccRecipients?.map(r => r.emailAddress?.address).join(", "),
      date: m.receivedDateTime,
      snippet: m.bodyPreview,
      body: m.body?.content ?? "",
      htmlBody: m.body?.contentType === "html" ? m.body?.content : undefined,
      attachments: m.attachments?.map(a => ({
        filename: a.name,
        size: a.size,
        mimeType: a.contentType,
        attachmentId: a.id,
      })),
      hasAttachment: m.hasAttachments,
      threadId: m.conversationId,
    };
  }

  async getThread(
    userId: string,
    threadId: string,
  ): Promise<{
    id: string;
    snippet: string;
    messages: OutlookMessage[];
  }> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(
      `${GRAPH_API_BASE}/me/messages?$filter=conversationId eq '${threadId}'&$orderby=receivedDateTime asc`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Outlook get thread failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Outlook API error: ${res.status}`);
    }

    const data = (await res.json()) as {
      value: Array<{
        id: string;
        subject: string;
        from: { emailAddress: { address: string; name?: string } };
        toRecipients: Array<{
          emailAddress: { address: string; name?: string };
        }>;
        ccRecipients?: Array<{
          emailAddress: { address: string; name?: string };
        }>;
        receivedDateTime: string;
        bodyPreview: string;
        body: { content: string; contentType: string };
        hasAttachments: boolean;
        conversationId: string;
        internetMessageId?: string;
      }>;
    };

    const messages: OutlookMessage[] = data.value.map(m => ({
      id: m.id,
      subject: m.subject,
      from: m.from?.emailAddress?.address ?? "",
      to: m.toRecipients?.map(r => r.emailAddress?.address).join(", ") ?? "",
      cc: m.ccRecipients?.map(r => r.emailAddress?.address).join(", "),
      date: m.receivedDateTime,
      snippet: m.bodyPreview,
      body: m.body?.content ?? "",
      htmlBody: m.body?.contentType === "html" ? m.body?.content : undefined,
      hasAttachment: m.hasAttachments,
      threadId: m.conversationId,
    }));

    return {
      id: threadId,
      snippet: messages[0]?.snippet ?? "",
      messages,
    };
  }

  async sendMessage(input: OutlookSendInput): Promise<OutlookSendResult> {
    const accessToken = await this.getAccessToken(input.userId);

    const message = {
      subject: input.subject,
      body: {
        contentType: input.html ? "HTML" : "Text",
        content: input.body,
      },
      toRecipients: input.to.split(",").map(email => ({
        emailAddress: { address: email.trim() },
      })),
      ...(input.cc && {
        ccRecipients: input.cc.split(",").map(email => ({
          emailAddress: { address: email.trim() },
        })),
      }),
      ...(input.bcc && {
        bccRecipients: input.bcc.split(",").map(email => ({
          emailAddress: { address: email.trim() },
        })),
      }),
      ...(input.inReplyTo && {
        internetMessageHeaders: [
          { name: "In-Reply-To", value: input.inReplyTo },
          ...(input.references
            ? [{ name: "References", value: input.references }]
            : []),
        ],
      }),
    };

    const res = await fetch(`${GRAPH_API_BASE}/me/sendMail`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message, saveToSentItems: true }),
    });

    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Outlook send message failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Outlook API error: ${res.status}`);
    }

    return {
      id: "",
      threadId: input.threadId ?? "",
    };
  }

  async listFolders(
    userId: string,
  ): Promise<Array<{ id: string; displayName: string }>> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(
      `${GRAPH_API_BASE}/me/mailFolders?$select=id,displayName`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Outlook list folders failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Outlook API error: ${res.status}`);
    }

    const data = (await res.json()) as {
      value: Array<{ id: string; displayName: string }>;
    };

    return data.value.map(f => ({ id: f.id, displayName: f.displayName }));
  }

  async getAttachment(
    userId: string,
    messageId: string,
    attachmentId: string,
  ): Promise<OutlookAttachment> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(
      `${GRAPH_API_BASE}/me/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Outlook get attachment failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Outlook API error: ${res.status}`);
    }

    const data = (await res.json()) as {
      id: string;
      name: string;
      contentType?: string;
      size: number;
      contentBytes?: string;
    };

    return {
      filename: data.name,
      mimeType: data.contentType ?? "application/octet-stream",
      size: data.size,
      data: data.contentBytes ?? "",
    };
  }

  generateState(userId: string): string {
    const nonce = randomBytes(12).toString("hex");
    const value = `${userId}.${nonce}`;
    return `${value}.${this.sign(value)}`;
  }

  verifyState(state: string): string | null {
    const parts = state.split(".");
    if (parts.length !== 3) return null;
    const [userId, nonce, signature] = parts;
    const value = `${userId}.${nonce}`;
    const expectedSignature = this.sign(value);
    const a = Buffer.from(signature);
    const b = Buffer.from(expectedSignature);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return userId;
  }

  private sign(value: string): string {
    return createHmac("sha256", this.stateKey)
      .update(value)
      .digest("base64url");
  }

  private async getEmailFromIdToken(
    idToken: string,
  ): Promise<string | undefined> {
    try {
      const parts = idToken.split(".");
      if (parts.length !== 3) return undefined;
      const payload = parts[1];
      const decoded = Buffer.from(payload, "base64").toString("utf-8");
      const parsed = JSON.parse(decoded);
      return parsed.preferred_username || parsed.email || parsed.upn;
    } catch {
      return undefined;
    }
  }
}
