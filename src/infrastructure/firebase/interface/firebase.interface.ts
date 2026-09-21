export interface FirebasePushPayload {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}
