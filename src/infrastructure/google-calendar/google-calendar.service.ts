import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, randomBytes, randomUUID } from "crypto";
import { OAuth2Client } from "google-auth-library";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EnvironmentConfig } from "@/config";
import { EncryptionUtil } from "@/common/utils/encryption.utils";
import { GoogleCalendarTokenRepository } from "@/infrastructure/database/google-calendar/google-calendar-token.repository";

export interface GoogleCalendarConnection {
  connected: boolean;
  googleEmail?: string;
  scopes?: string[];
}

export interface GoogleMeetEventInput {
  userId: string;
  summary: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  timezone: string;
  attendees?: Array<{ email: string; displayName?: string }>;
}

export interface GoogleMeetEventResult {
  eventId: string;
  hangoutLink: string;
  htmlLink: string;
}

const CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3";

/**
 * GoogleCalendarService
 * Per-recruiter Google Calendar OAuth: generates consent URLs, exchanges the
 * authorization code, stores tokens encrypted at rest, refreshes access tokens
 * when expired, and creates Calendar events with a Google Meet conference
 * (`conferenceDataVersion=1`) via the Calendar v3 REST API.
 */
@Injectable()
export class GoogleCalendarService {
  private readonly logger = new StructuredLogger(GoogleCalendarService.name);
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;
  private readonly scopes: string[];
  private readonly stateKey: string;

  constructor(
    private readonly configService: ConfigService<EnvironmentConfig>,
    private readonly tokenRepo: GoogleCalendarTokenRepository,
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
      this.configService.get("google.callback_url", {
        infer: true,
      }) || "";
    this.scopes = this.configService.get("google.calendar_scopes", {
      infer: true,
    }) || ["https://www.googleapis.com/auth/calendar.events"];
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

  async getConnection(userId: string): Promise<GoogleCalendarConnection> {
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
      throw new Error("Google Calendar is not connected");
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

  async createMeetEvent(
    input: GoogleMeetEventInput,
  ): Promise<GoogleMeetEventResult> {
    const accessToken = await this.getAccessToken(input.userId);
    const event = {
      summary: input.summary,
      description: input.description,
      start: {
        dateTime: input.startTime.toISOString(),
        timeZone: input.timezone,
      },
      end: {
        dateTime: input.endTime.toISOString(),
        timeZone: input.timezone,
      },
      attendees: input.attendees?.map(a => ({
        email: a.email,
        displayName: a.displayName,
      })),
      conferenceData: {
        createRequest: {
          requestId: randomUUID(),
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    };

    const res = await fetch(
      `${CALENDAR_API_BASE}/calendars/primary/events?conferenceDataVersion=1`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(event),
      },
    );

    if (!res.ok) {
      const body = await res.text();
      this.logger.error("Create Meet event failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Google Calendar API error: ${res.status}`);
    }

    const data = await res.json();
    return {
      eventId: data.id,
      hangoutLink: data.hangoutLink,
      htmlLink: data.htmlLink,
    };
  }

  async updateEvent(input: {
    userId: string;
    eventId: string;
    startTime: Date;
    endTime: Date;
    timezone: string;
  }): Promise<void> {
    const accessToken = await this.getAccessToken(input.userId);
    const res = await fetch(
      `${CALENDAR_API_BASE}/calendars/primary/events/${encodeURIComponent(input.eventId)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          start: {
            dateTime: input.startTime.toISOString(),
            timeZone: input.timezone,
          },
          end: {
            dateTime: input.endTime.toISOString(),
            timeZone: input.timezone,
          },
        }),
      },
    );
    if (!res.ok && res.status !== 410 && res.status !== 404) {
      const body = await res.text();
      this.logger.error("Update Meet event failed", null, {
        status: res.status,
        body,
      });
      throw new Error(`Google Calendar API error: ${res.status}`);
    }
  }

  async deleteEvent(userId: string, eventId: string): Promise<void> {
    const accessToken = await this.getAccessToken(userId);
    const res = await fetch(
      `${CALENDAR_API_BASE}/calendars/primary/events/${encodeURIComponent(eventId)}`,
      { method: "DELETE", headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!res.ok && res.status !== 410 && res.status !== 404) {
      throw new Error(`Google Calendar API error: ${res.status}`);
    }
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
