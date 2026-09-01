import { GoogleCalendarTokenData } from "../interface/google-calendar-token.interface";

export class GoogleCalendarToken {
  private constructor(private readonly props: GoogleCalendarTokenData) {}

  static create(
    props: Omit<GoogleCalendarTokenData, "id" | "created_at" | "updated_at">,
  ): GoogleCalendarToken {
    const now = new Date();
    return new GoogleCalendarToken({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: GoogleCalendarTokenData): GoogleCalendarToken {
    return new GoogleCalendarToken({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get userId(): string {
    return this.props.user_id;
  }

  get googleEmail(): string | undefined {
    return this.props.google_gmail;
  }

  get accessTokenEnc(): string {
    return this.props.access_token_enc;
  }

  get refreshTokenEnc(): string | undefined {
    return this.props.refresh_token_enc;
  }

  get expiresAt(): Date | undefined {
    return this.props.expires_at;
  }

  get scopes(): string[] | undefined {
    return this.props.scopes;
  }

  get createdAt(): Date {
    return this.props.created_at;
  }

  get updatedAt(): Date {
    return this.props.updated_at;
  }

  update(patch: Partial<GoogleCalendarTokenData>): GoogleCalendarToken {
    return new GoogleCalendarToken({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): GoogleCalendarTokenData {
    return { ...this.props };
  }
}
