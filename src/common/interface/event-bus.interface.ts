import { DomainEvent } from "@/common/events/domain-event";

export interface IEventBus {
  publish<T extends DomainEvent>(event: T): Promise<void>;
  publishAsync<T extends DomainEvent>(event: T): Promise<void>;
  on?<T extends DomainEvent>(
    eventName: string,
    handler: (event: T) => Promise<void>,
  ): void;
  removeListener?(eventName: string, handler: (...args: any[]) => void): void;
}
