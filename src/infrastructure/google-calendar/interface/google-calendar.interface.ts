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

export interface GoogleExchangeCodeResult {
  accessToken: string;
  refreshToken?: string;
  expiryDate?: number;
  email?: string;
}

export interface GoogleSaveTokensInput {
  accessToken: string;
  refreshToken?: string;
  expiryDate?: number;
  email?: string;
}

export interface GoogleUpdateEventInput {
  userId: string;
  eventId: string;
  startTime: Date;
  endTime: Date;
  timezone: string;
}

/**
 * Contract for the Google Calendar provider.
 * All Calendar OAuth, token storage, and event creation concerns live behind
 * this interface so use cases stay provider-agnostic.
 */
export interface IGoogleCalendarService {
  generateAuthUrl(userId: string): string;
  exchangeCode(code: string): Promise<GoogleExchangeCodeResult>;
  saveTokensForUser(userId: string, data: GoogleSaveTokensInput): Promise<void>;
  getConnection(userId: string): Promise<GoogleCalendarConnection>;
  disconnect(userId: string): Promise<void>;
  getAccessToken(userId: string): Promise<string>;
  createMeetEvent(input: GoogleMeetEventInput): Promise<GoogleMeetEventResult>;
  updateEvent(input: GoogleUpdateEventInput): Promise<void>;
  deleteEvent(userId: string, eventId: string): Promise<void>;
  generateState(userId: string): string;
  verifyState(state: string): string | null;
}
