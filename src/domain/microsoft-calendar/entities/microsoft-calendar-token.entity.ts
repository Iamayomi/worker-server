import { MicrosoftCalendarTokenData } from "../interface/microsoft-calendar.interface";

export class MicrosoftCalendarToken {
  private constructor(private readonly props: MicrosoftCalendarTokenData) {}

  static create(
    props: Omit<MicrosoftCalendarTokenData, "id" | "created_at" | "updated_at">,
  ): MicrosoftCalendarToken {
    const now = new Date();
    return new MicrosoftCalendarToken({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(
    props: MicrosoftCalendarTokenData,
  ): MicrosoftCalendarToken {
    return new MicrosoftCalendarToken({ ...props });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get userId(): string {
    return this.props.user_id;
  }

  get email(): string | undefined {
    return this.props.email;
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

  update(patch: Partial<MicrosoftCalendarTokenData>): MicrosoftCalendarToken {
    return new MicrosoftCalendarToken({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): MicrosoftCalendarTokenData {
    return { ...this.props };
  }
}
