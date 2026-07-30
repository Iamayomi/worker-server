import { Module, Global } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { EVENT_BUS } from "@/common";
import { EventBus } from "./event-bus";
import { AuthEventPublisher } from "./publishers/auth.publisher";
import { ApplicationEventPublisher } from "./publishers/application.publisher";
import { ChatEventPublisher } from "./publishers/chat.publisher";
import { EmailHandler } from "./handlers/email.handler";
import { NotificationHandler } from "./handlers/notification.handler";
import { AuthSubscriber } from "./subscribers/auth.subscriber";
import { ApplicationSubscriber } from "./subscribers/application.subscriber";
import { ChatSubscriber } from "./subscribers/chat.subscriber";
import { ResendModule } from "../resend/resend.module";
import { QueueModule } from "../queue/queue.module";

@Global()
@Module({
  imports: [
    EventEmitterModule.forRoot(),
    ConfigModule,
    ResendModule,
    QueueModule,
  ],
  providers: [
    EventBus,
    {
      provide: EVENT_BUS,
      useExisting: EventBus,
    },
    AuthEventPublisher,
    ApplicationEventPublisher,
    ChatEventPublisher,
    EmailHandler,
    NotificationHandler,
    AuthSubscriber,
    ApplicationSubscriber,
    ChatSubscriber,
  ],
  exports: [
    EVENT_BUS,
    EventBus,
    AuthEventPublisher,
    ApplicationEventPublisher,
    ChatEventPublisher,
    NotificationHandler,
  ],
})
export class EventsModule {}
