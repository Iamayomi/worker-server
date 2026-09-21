/**
 * User Context Interface for metadata
 */
export interface UserContext {
  userId: string;
  email?: string;
  accountType?: string;
  roles?: string[];
  // JWT claims
  sub: string;
  iss?: string;
  aud?: string;
  exp?: number;
  iat?: number;
  jti?: string;
  [key: string]: any;
}
