import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { DomainEvent } from "@/common/events/domain-event";
import { IEventBus } from "@/common/interface/event-bus.interface";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { QueueName, JobName } from "@/common";
import {
  isTransientRedisError,
  redisErrorCode,
} from "@/common/utils/redis-error.util";
import { SerializedEvent } from "./interface/serialized-event.interface";

export { SerializedEvent } from "./interface/serialized-event.interface";

type EventHandler<T extends DomainEvent = DomainEvent> = (
  event: T,
) => Promise<void> | void;

@Injectable()
export class EventBus implements IEventBus {
  private readonly logger = new StructuredLogger(EventBus.name);
  private readonly handlers = new Map<string, EventHandler[]>();

  constructor(
    @InjectQueue(QueueName.EVENTS)
    private readonly eventsQueue: Queue<SerializedEvent>,
  ) {
    this.eventsQueue.on("error", error => {
      const err = error instanceof Error ? error : new Error(String(error));
      if (isTransientRedisError(err)) {
        this.logger.debug("Events queue transient connection error", {
          code: redisErrorCode(err),
          message: err.message,
        });
        return;
      }
      this.logger.error("Events queue connection error", err);
    });
  }

  async publish<T extends DomainEvent>(event: T): Promise<void> {
    this.logger.debug("Publishing event", {
      event_name: event.eventName,
      timestamp: event.timestamp,
    });

    await this.enqueue(event);
  }

  async publishAsync<T extends DomainEvent>(event: T): Promise<void> {
    this.logger.debug("Publishing async event", {
      event_name: event.eventName,
    });

    await this.enqueue(event);
  }

  private async enqueue(event: DomainEvent): Promise<void> {
    try {
      const serialized: SerializedEvent = {
        eventName: event.eventName,
        timestamp: event.timestamp.toISOString(),
        correlationId: event.correlationId,
        payload: this.serializeEvent(event),
      };

      await this.eventsQueue.add(JobName.PROCESS_EVENT, serialized, {
        removeOnComplete: 100,
        removeOnFail: 1000,
      });
    } catch (error) {
      // Non-fatal: the event failed to be enqueued. Log and continue —
      // the caller's business logic must not fail because of event delivery.
      this.logger.error(
        "Failed to enqueue event",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
        { event_name: event.eventName },
      );
    }
  }

  /**
   * Dispatches a serialized event to the in-memory registered handlers.
   * Called by the EVENTS queue processor after a job is consumed.
   */
  async dispatch(serialized: SerializedEvent): Promise<void> {
    try {
      const event = this.deserializeEvent(serialized);

      if (!event) {
        this.logger.warn("Failed to deserialize event", {
          event_name: serialized.eventName,
        });
        return;
      }

      this.logger.debug("Dispatching event to local handlers", {
        event_name: serialized.eventName,
      });

      await this.dispatchToLocalHandlers(serialized.eventName, event);
    } catch (error) {
      this.logger.error(
        "Failed to dispatch event",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
        { event_name: serialized.eventName },
      );
    }
  }

  on<T extends DomainEvent>(
    eventName: string,
    handler: (event: T) => Promise<void> | void,
  ): void {
    this.logger.debug("Subscribing to event", { event_name: eventName });

    const existing = this.handlers.get(eventName) || [];
    existing.push(handler as EventHandler);
    this.handlers.set(eventName, existing);
  }

  once<T extends DomainEvent>(
    eventName: string,
    handler: (event: T) => Promise<void> | void,
  ): void {
    const wrapped: EventHandler = async event => {
      this.removeListener(eventName, wrapped);
      await handler(event as T);
    };

    this.on(eventName, wrapped);
  }

  removeListener(eventName: string, handler: EventHandler): void {
    const existing = this.handlers.get(eventName) || [];
    this.handlers.set(
      eventName,
      existing.filter(h => h !== handler),
    );
  }

  private async dispatchToLocalHandlers(
    eventName: string,
    event: DomainEvent,
  ): Promise<void> {
    const handlers = this.handlers.get(eventName) || [];
    await Promise.all(
      handlers.map(handler =>
        Promise.resolve(handler(event)).catch(error => {
          this.logger.error(`Handler for ${eventName} failed`, error);
        }),
      ),
    );
  }

  private serializeEvent(event: DomainEvent): Record<string, any> {
    // Extract all properties except eventName, timestamp, correlationId
    // (those are already in the envelope)
    /* eslint-disable @typescript-eslint/no-unused-vars */
    const {
      eventName: _en,
      timestamp: _ts,
      correlationId: _ci,
      ...rest
    } = event as any;
    /* eslint-enable @typescript-eslint/no-unused-vars */
    return rest;
  }

  private deserializeEvent(serialized: SerializedEvent): DomainEvent | null {
    try {
      // Reconstruct a minimal DomainEvent-like object.
      // We use Object.create + assign to preserve the eventName getter
      // and satisfy the instanceof check if any subscriber uses it.
      const event = Object.create(DomainEvent.prototype);
      Object.defineProperty(event, "eventName", {
        value: serialized.eventName,
        writable: false,
        enumerable: true,
      });
      event.timestamp = new Date(serialized.timestamp);
      event.correlationId = serialized.correlationId;

      // Copy payload properties onto the event
      if (serialized.payload && typeof serialized.payload === "object") {
        for (const [key, value] of Object.entries(serialized.payload)) {
          event[key] = value;
        }
      }

      return event as DomainEvent;
    } catch {
      return null;
    }
  }
}
