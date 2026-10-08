export interface MicrosoftIdTokenPayload {
  email: string;
  email_verified?: boolean;
  given_name?: string;
  family_name?: string;
}

export interface MicrosoftTokenVerificationResult {
  payload: MicrosoftIdTokenPayload | null;
}

export interface IMicrosoftOauthService {
  verifyIdToken(idToken: string): Promise<MicrosoftIdTokenPayload | null>;
}
