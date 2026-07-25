import { DomainEvent } from "@/common/events/domain-event";

export interface IEventBus {
  publish<T extends DomainEvent>(event: T): Promise<void>;
  publishAsync<T extends DomainEvent>(event: T): Promise<void>;
}
