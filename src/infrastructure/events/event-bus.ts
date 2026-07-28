import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { EventEmitter2, ListenerFn } from "eventemitter2";
import Redis from "ioredis";
import { ConfigService } from "@nestjs/config";
import { DomainEvent } from "@/common/events/domain-event";
import { IEventBus } from "@/common/interface/event-bus.interface";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { EnvironmentConfig } from "@/config";

const REDIS_EVENT_CHANNEL = "app:events";

interface SerializedEvent {
  eventName: string;
  timestamp: string;
  correlationId?: string;
  payload: Record<string, any>;
}

@Injectable()
export class EventBus implements IEventBus, OnModuleDestroy {
  private readonly logger = new StructuredLogger(EventBus.name);
  private readonly pubClient: Redis;
  private readonly subClient: Redis;
  private isSubscribed = false;

  constructor(
    private readonly emitter: EventEmitter2,
    private readonly configService: ConfigService<EnvironmentConfig>,
  ) {
    const cacheConfig = this.configService.get("cache.redis", { infer: true });
    const uri = cacheConfig?.uri || "redis://localhost:6379";

    // Separate connections for Pub/Sub (Redis requires dedicated connections)
    this.pubClient = new Redis(uri, {
      password: cacheConfig?.password,
      db: cacheConfig?.db,
      maxRetriesPerRequest: null,
    });

    this.subClient = new Redis(uri, {
      password: cacheConfig?.password,
      db: cacheConfig?.db,
      maxRetriesPerRequest: null,
    });

    this.subClient.on("message", (channel, message) => {
      if (channel === REDIS_EVENT_CHANNEL) {
        this.handleIncomingEvent(message);
      }
    });

    this.subClient.on("error", error => {
      this.logger.error("Redis Pub/Sub subscriber error", error);
    });

    this.pubClient.on("error", error => {
      this.logger.error("Redis Pub/Sub publisher error", error);
    });

    this.subscribeToRedis();
  }

  async onModuleDestroy(): Promise<void> {
    await this.subClient.unsubscribe(REDIS_EVENT_CHANNEL);
    await this.subClient.quit();
    await this.pubClient.quit();
    this.logger.info("Redis Pub/Sub connections closed");
  }

  private async subscribeToRedis(): Promise<void> {
    try {
      await this.subClient.subscribe(REDIS_EVENT_CHANNEL);
      this.isSubscribed = true;
      this.logger.info("Subscribed to Redis event channel", {
        channel: REDIS_EVENT_CHANNEL,
      });
    } catch (error) {
      this.logger.error("Failed to subscribe to Redis channel", error);
    }
  }

  async publish<T extends DomainEvent>(event: T): Promise<void> {
    this.logger.debug("Publishing event", {
      event_name: event.eventName,
      timestamp: event.timestamp,
    });

    // Publish to Redis — the subscriber on this and other instances
    // will receive the message and emit locally via @OnEvent handlers.
    await this.publishToRedis(event);
  }

  async publishAsync<T extends DomainEvent>(event: T): Promise<void> {
    this.logger.debug("Publishing async event", {
      event_name: event.eventName,
    });

    await this.publishToRedis(event);
  }

  on<T extends DomainEvent>(
    eventName: string,
    handler: (event: T) => Promise<void>,
  ): void {
    this.logger.debug("Subscribing to event", { event_name: eventName });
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

  private async publishToRedis(event: DomainEvent): Promise<void> {
    if (!this.isSubscribed) return;

    try {
      const serialized: SerializedEvent = {
        eventName: event.eventName,
        timestamp: event.timestamp.toISOString(),
        correlationId: event.correlationId,
        payload: this.serializeEvent(event),
      };

      await this.pubClient.publish(
        REDIS_EVENT_CHANNEL,
        JSON.stringify(serialized),
      );
    } catch (error) {
      // Non-fatal: the event failed to propagate to other instances.
      // Log and continue — the originating instance will still receive
      // the event via its own Redis subscriber.
      this.logger.error(
        "Failed to publish event to Redis",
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

  private handleIncomingEvent(message: string): void {
    try {
      const serialized: SerializedEvent = JSON.parse(message);
      const event = this.deserializeEvent(serialized);

      if (!event) {
        this.logger.warn("Failed to deserialize Redis event", {
          event_name: serialized.eventName,
        });
        return;
      }

      this.logger.debug("Received event from Redis", {
        event_name: serialized.eventName,
      });

      // Emit locally so @OnEvent subscribers handle it
      this.emitter.emit(serialized.eventName, event);
    } catch (error) {
      this.logger.error(
        "Failed to handle incoming Redis event",
        error instanceof Error
          ? error
          : new Error(
              typeof error === "string"
                ? error
                : (JSON.stringify(error) ?? "Unknown error"),
            ),
      );
    }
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
