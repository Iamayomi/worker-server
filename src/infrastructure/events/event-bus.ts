import { Injectable } from "@nestjs/common";
import { EventEmitter2, ListenerFn } from "eventemitter2";
import { DomainEvent } from "@/common/events/domain-event";
import { IEventBus } from "@/common/interface/event-bus.interface";
import { StructuredLogger } from "@/common/logging/structured-logger";

@Injectable()
export class EventBus implements IEventBus {
  private readonly logger = new StructuredLogger(EventBus.name);

  constructor(private readonly emitter: EventEmitter2) {}

  async publish<T extends DomainEvent>(event: T): Promise<void> {
    this.logger.debug("Publishing event", {
      event_name: event.eventName,
      timestamp: event.timestamp,
    });

    this.emitter.emit(event.eventName, event);
  }

  async publishAsync<T extends DomainEvent>(event: T): Promise<void> {
    this.logger.debug("Publishing async event", {
      event_name: event.eventName,
    });

    await this.emitter.emitAsync(event.eventName, event);
  }

  on<T extends DomainEvent>(
    eventName: string,
    handler: (event: T) => Promise<void>,
  ): void {
    this.logger.debug("Subscribing to event", {
      event_name: eventName,
    });
    this.emitter.on(eventName, handler as ListenerFn);
  }

  once<T extends DomainEvent>(
    eventName: string,
    handler: (event: T) => Promise<void>,
  ): void {
    this.emitter.once(eventName, handler as ListenerFn);
  }

  removeListener(eventName: string, handler: (...args: any[]) => void): void {
    this.emitter.removeListener(eventName, handler as ListenerFn);
  }
}
