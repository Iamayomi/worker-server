import { EventName } from "@/common/enums/event.enum";

export abstract class DomainEvent {
  abstract readonly eventName: EventName;
  readonly timestamp: Date;
  readonly correlationId?: string;

  constructor(correlationId?: string) {
    this.timestamp = new Date();
    this.correlationId = correlationId;
  }
}
