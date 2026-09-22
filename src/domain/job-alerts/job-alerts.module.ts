import { Module, forwardRef } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { QueueModule } from "@/infrastructure/queue/queue.module";
import { QueueName } from "@/common";
import { CreateJobAlertUseCase } from "./use-cases/create-job-alert.usecase";
import { ListJobAlertsUseCase } from "./use-cases/list-job-alerts.usecase";
import { UpdateJobAlertUseCase } from "./use-cases/update-job-alert.usecase";
import { DeleteJobAlertUseCase } from "./use-cases/delete-job-alert.usecase";
import { SubscribeJobAlertUseCase } from "./use-cases/subscribe-job-alert.usecase";
import { UnsubscribeJobAlertUseCase } from "./use-cases/unsubscribe-job-alert.usecase";
import { SendJobAlertDigestUseCase } from "./use-cases/send-job-alert-digest.usecase";
import { JobAlertDigestProcessor } from "@/infrastructure/queue/processors/job-alert-digest.processor";
import { JobAlertDigestScheduler } from "@/infrastructure/queue/schedulers/job-alert-digest.scheduler";
import { JobAlertPolicy } from "./policies/job-alert-policy";

const useCases = [
  CreateJobAlertUseCase,
  ListJobAlertsUseCase,
  UpdateJobAlertUseCase,
  DeleteJobAlertUseCase,
  SubscribeJobAlertUseCase,
  UnsubscribeJobAlertUseCase,
  SendJobAlertDigestUseCase,
];

@Module({
  imports: [
    InfrastructureModule,
    forwardRef(() => QueueModule),
    BullModule.registerQueue({
      name: QueueName.JOB_ALERT_DIGEST,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      },
    }),
  ],
  providers: [
    ...useCases,
    JobAlertPolicy,
    JobAlertDigestProcessor,
    JobAlertDigestScheduler,
  ],
  exports: [...useCases, JobAlertPolicy],
})
export class JobAlertsModule {}
