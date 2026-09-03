import { Module, Global } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { BullModule } from "@nestjs/bullmq";
import { EVENT_BUS, QueueName } from "@/common";
import { EventBus } from "./event-bus";
import { EventProcessor } from "./event.processor";
import { AuthEventPublisher } from "./publishers/auth.publisher";
import { JobAlertPublisher } from "./publishers/job-alert.publisher";
import { BillingEventPublisher } from "./publishers/billing.publisher";
import { EmailHandler } from "./handlers/email.handler";
import { NotificationHandler } from "./handlers/notification.handler";
import { AuthSubscriber } from "./subscribers/auth.subscriber";
import { JobAlertSubscriber } from "./subscribers/job-alert.subscriber";
import { BillingSubscriber } from "./subscribers/billing.subscriber";
import { ResendModule } from "../resend/resend.module";
import { PushNotificationService } from "../notification/push-notification.service";

@Global()
@Module({
  imports: [
    ConfigModule,
    ResendModule,
    BullModule.registerQueue({
      name: QueueName.EVENTS,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 1000 },
        removeOnComplete: 100,
        removeOnFail: 1000,
      },
    }),
  ],
  providers: [
    EventBus,
    {
      provide: EVENT_BUS,
      useExisting: EventBus,
    },
    EventProcessor,
    AuthEventPublisher,
    JobAlertPublisher,
    BillingEventPublisher,
    EmailHandler,
    NotificationHandler,
    PushNotificationService,
    AuthSubscriber,
    JobAlertSubscriber,
    BillingSubscriber,
  ],
  exports: [
    EVENT_BUS,
    EventBus,
    AuthEventPublisher,
    JobAlertPublisher,
    BillingEventPublisher,
    NotificationHandler,
    EmailHandler,
  ],
})
export class EventsModule {}
