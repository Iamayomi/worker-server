export interface SerializedEvent {
  eventName: string;
  timestamp: string;
  correlationId?: string;
  payload: Record<string, any>;
}
