import { GoogleGmailTokenData } from "../interface/google-gmail-token.interface";

export class GoogleGmailToken {
  private constructor(private readonly props: GoogleGmailTokenData) {}

  static create(
    props: Omit<GoogleGmailTokenData, "id" | "created_at" | "updated_at">,
  ): GoogleGmailToken {
    const now = new Date();
    return new GoogleGmailToken({
      ...props,
      created_at: now,
      updated_at: now,
    });
  }

  static fromPersistence(props: GoogleGmailTokenData): GoogleGmailToken {
    return new GoogleGmailToken({ ...props });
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

  update(patch: Partial<GoogleGmailTokenData>): GoogleGmailToken {
    return new GoogleGmailToken({
      ...this.props,
      ...patch,
      updated_at: new Date(),
    });
  }

  snapshot(): GoogleGmailTokenData {
    return { ...this.props };
  }
}
