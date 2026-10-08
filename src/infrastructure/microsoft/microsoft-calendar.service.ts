import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { EnvironmentConfig } from "@/config";
import { EncryptionUtil } from "@/common/utils/encryption.utils";
import { VideoProviderTokenRepository } from "@/infrastructure/database/video-provider/video-provider-token.repository";
import { VideoProvider } from "@/common";

interface EventInput {
  userId: string;
  summary: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  timezone: string;
  attendees?: Array<{ email: string; displayName?: string }>;
}

@Injectable()
export class MicrosoftCalendarService {
  private readonly config: EnvironmentConfig["interview_providers"];
  private readonly stateKey: string;

  constructor(
    configService: ConfigService<EnvironmentConfig>,
    private readonly tokens: VideoProviderTokenRepository,
    private readonly encryption: EncryptionUtil,
  ) {
    this.config = configService.get("interview_providers", { infer: true })!;
    this.stateKey =
      configService.get("jwt.secret", { infer: true }) ||
      "video-provider-state";
  }

  generateAuthUrl(provider: VideoProvider, userId: string): string {
    const state = this.createState(provider, userId);
    if (provider === VideoProvider.MICROSOFT_TEAMS) {
      if (!this.config.microsoft_client_id)
        throw new Error("Microsoft OAuth is not configured");
      const query = new URLSearchParams({
        client_id: this.config.microsoft_client_id,
        response_type: "code",
        redirect_uri: this.config.microsoft_callback_url,
        response_mode: "query",
        scope: "offline_access User.Read Calendars.ReadWrite",
        state,
      });
      return `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${query}`;
    }
    if (!this.config.zoom_client_id)
      throw new Error("Zoom OAuth is not configured");
    const query = new URLSearchParams({
      response_type: "code",
      client_id: this.config.zoom_client_id,
      redirect_uri: this.config.zoom_callback_url,
      state,
    });
    return `https://zoom.us/oauth/authorize?${query}`;
  }

  private createState(provider: VideoProvider, userId: string): string {
    const nonce = randomBytes(12).toString("hex");
    const value = `${provider}.${userId}.${nonce}`;
    return `${value}.${this.sign(value)}`;
  }

  private parseState(state: string, expected: VideoProvider) {
    const [provider, userId, nonce, signature] = state.split(".");
    const value = `${provider}.${userId}.${nonce}`;
    if (!provider || !userId || !nonce || !signature || provider !== expected)
      return null;
    const expectedSignature = this.sign(value);
    const a = Buffer.from(signature);
    const b = Buffer.from(expectedSignature);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return userId;
  }

  private sign(value: string) {
    return createHmac("sha256", this.stateKey)
      .update(value)
      .digest("base64url");
  }

  async callback(provider: VideoProvider, code: string, state: string) {
    const userId = this.parseState(state, provider);
    if (!userId) throw new Error("Invalid OAuth state");
    const config =
      provider === VideoProvider.MICROSOFT_TEAMS
        ? {
            id: this.config.microsoft_client_id,
            secret: this.config.microsoft_client_secret,
            redirect: this.config.microsoft_callback_url,
          }
        : {
            id: this.config.zoom_client_id,
            secret: this.config.zoom_client_secret,
            redirect: this.config.zoom_callback_url,
          };
    const tokens = await this.exchangeCode(provider, code, config);
    const email =
      provider === VideoProvider.MICROSOFT_TEAMS
        ? await this.microsoftEmail(tokens.access_token)
        : await this.zoomEmail(tokens.access_token);
    await this.tokens.upsertConnection({
      user_id: userId,
      provider,
      provider_email: email,
      access_token_enc: this.encryption.encrypt(tokens.access_token),
      refresh_token_enc: tokens.refresh_token
        ? this.encryption.encrypt(tokens.refresh_token)
        : undefined,
      expires_at: new Date(Date.now() + (tokens.expires_in || 3600) * 1000),
      scopes: tokens.scope?.split(" ") ?? [],
    });
    return { userId, email };
  }

  private async exchangeCode(
    provider: VideoProvider,
    code: string,
    config: { id: string; secret: string; redirect: string },
  ) {
    const url =
      provider === VideoProvider.MICROSOFT_TEAMS
        ? "https://login.microsoftonline.com/common/oauth2/v2.0/token"
        : "https://zoom.us/oauth/token";
    const params = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: config.redirect,
      client_id: config.id,
      client_secret: config.secret,
    });
    const headers: Record<string, string> = {
      "Content-Type": "application/x-www-form-urlencoded",
    };
    if (provider === VideoProvider.ZOOM)
      headers.Authorization = `Basic ${Buffer.from(`${config.id}:${config.secret}`).toString("base64")}`;
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: params,
    });
    if (!response.ok)
      throw new Error(`${provider} token exchange failed (${response.status})`);
    return response.json() as Promise<{
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    }>;
  }

  async status(userId: string, provider: VideoProvider) {
    const token = await this.tokens.findConnection(userId, provider);
    return { connected: !!token, email: token?.provider_email };
  }

  async disconnect(userId: string, provider: VideoProvider) {
    await this.tokens.deleteConnection(userId, provider);
  }

  async createEvent(provider: VideoProvider, input: EventInput) {
    const accessToken = await this.getAccessToken(input.userId, provider);
    if (provider === VideoProvider.MICROSOFT_TEAMS) {
      const response = await fetch(
        "https://graph.microsoft.com/v1.0/me/events",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            Prefer: 'outlook.timezone="UTC"',
          },
          body: JSON.stringify({
            subject: input.summary,
            body: { contentType: "text", content: input.description ?? "" },
            start: { dateTime: input.startTime.toISOString(), timeZone: "UTC" },
            end: { dateTime: input.endTime.toISOString(), timeZone: "UTC" },
            attendees: (input.attendees ?? []).map(a => ({
              emailAddress: { address: a.email, name: a.displayName },
              type: "required",
            })),
            isOnlineMeeting: true,
            onlineMeetingProvider: "teamsForBusiness",
          }),
        },
      );
      if (!response.ok)
        throw new Error(
          `Microsoft Graph event creation failed (${response.status})`,
        );
      const event = await response.json();
      const link = event.onlineMeeting?.joinUrl;
      if (!event.id || !link)
        throw new Error("Microsoft Graph did not return a Teams join link");
      return { eventId: event.id as string, meetingLink: link as string };
    }

    const response = await fetch("https://api.zoom.us/v2/users/me/meetings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        topic: input.summary,
        agenda: input.description,
        type: 2,
        start_time: input.startTime.toISOString(),
        duration: Math.max(
          1,
          Math.round(
            (input.endTime.getTime() - input.startTime.getTime()) / 60000,
          ),
        ),
        timezone: "UTC",
        settings: {
          meeting_invitees: (input.attendees ?? []).map(a => ({
            email: a.email,
          })),
        },
      }),
    });
    if (!response.ok)
      throw new Error(`Zoom meeting creation failed (${response.status})`);
    const meeting = await response.json();
    if (!meeting.id || !meeting.join_url)
      throw new Error("Zoom did not return a meeting link");
    return {
      eventId: String(meeting.id),
      meetingLink: meeting.join_url as string,
    };
  }

  async updateEvent(
    provider: VideoProvider,
    userId: string,
    eventId: string,
    startTime: Date,
    durationMinutes: number,
  ) {
    const accessToken = await this.getAccessToken(userId, provider);
    const response =
      provider === VideoProvider.MICROSOFT_TEAMS
        ? await fetch(
            `https://graph.microsoft.com/v1.0/me/events/${encodeURIComponent(eventId)}`,
            {
              method: "PATCH",
              headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
                Prefer: 'outlook.timezone="UTC"',
              },
              body: JSON.stringify({
                start: { dateTime: startTime.toISOString(), timeZone: "UTC" },
                end: {
                  dateTime: new Date(
                    startTime.getTime() + durationMinutes * 60000,
                  ).toISOString(),
                  timeZone: "UTC",
                },
              }),
            },
          )
        : await fetch(
            `https://api.zoom.us/v2/meetings/${encodeURIComponent(eventId)}`,
            {
              method: "PATCH",
              headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                start_time: startTime.toISOString(),
                duration: durationMinutes,
                timezone: "UTC",
              }),
            },
          );
    if (!response.ok && response.status !== 404 && response.status !== 410)
      throw new Error(
        `${provider} calendar update failed (${response.status})`,
      );
  }

  async deleteEvent(provider: VideoProvider, userId: string, eventId: string) {
    const accessToken = await this.getAccessToken(userId, provider);
    const url =
      provider === VideoProvider.MICROSOFT_TEAMS
        ? `https://graph.microsoft.com/v1.0/me/events/${encodeURIComponent(eventId)}`
        : `https://api.zoom.us/v2/meetings/${encodeURIComponent(eventId)}`;
    const response = await fetch(url, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok && response.status !== 404 && response.status !== 410)
      throw new Error(`${provider} event deletion failed (${response.status})`);
  }

  private async getAccessToken(
    userId: string,
    provider: VideoProvider,
  ): Promise<string> {
    const token = await this.tokens.findConnection(userId, provider);
    if (!token) throw new Error(`${provider} is not connected`);
    const refreshToken = token.refresh_token_enc
      ? this.encryption.decrypt(token.refresh_token_enc)
      : undefined;
    if (
      !token.expires_at ||
      token.expires_at.getTime() - Date.now() < 5 * 60000
    ) {
      if (!refreshToken)
        throw new Error(
          `${provider} authorization expired. Reconnect the account.`,
        );
      const microsoft = provider === "microsoft_teams";
      const id = microsoft
        ? this.config.microsoft_client_id
        : this.config.zoom_client_id;
      const secret = microsoft
        ? this.config.microsoft_client_secret
        : this.config.zoom_client_secret;
      const params = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: id,
        client_secret: secret,
      });
      if (microsoft)
        params.set("scope", "offline_access User.Read Calendars.ReadWrite");
      const headers: Record<string, string> = {
        "Content-Type": "application/x-www-form-urlencoded",
      };
      if (!microsoft)
        headers.Authorization = `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`;
      const url = microsoft
        ? "https://login.microsoftonline.com/common/oauth2/v2.0/token"
        : "https://zoom.us/oauth/token";
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: params,
      });
      if (!response.ok)
        throw new Error(
          `${provider} token refresh failed (${response.status})`,
        );
      const refreshed = await response.json();
      token.access_token_enc = this.encryption.encrypt(refreshed.access_token);
      if (refreshed.refresh_token)
        token.refresh_token_enc = this.encryption.encrypt(
          refreshed.refresh_token,
        );
      token.expires_at = new Date(Date.now() + refreshed.expires_in * 1000);
      await this.tokens.update(token.id, {
        access_token_enc: token.access_token_enc,
        refresh_token_enc: token.refresh_token_enc,
        expires_at: token.expires_at,
      });
      return refreshed.access_token;
    }
    return this.encryption.decrypt(token.access_token_enc);
  }

  private async microsoftEmail(accessToken: string) {
    const response = await fetch(
      "https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName",
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!response.ok) return undefined;
    const user = await response.json();
    return user.mail ?? user.userPrincipalName;
  }

  private async zoomEmail(accessToken: string) {
    const response = await fetch("https://api.zoom.us/v2/users/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) return undefined;
    const user = await response.json();
    return user.email as string | undefined;
  }
}
