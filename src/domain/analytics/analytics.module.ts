import { Module, forwardRef } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { QueueModule } from "@/infrastructure/queue/queue.module";
import { QueueName } from "@/common";
import { RecordAnalyticsEventUseCase } from "./use-cases/record-analytics-event.usecase";
import { GetTalentAnalyticsUseCase } from "./use-cases/get-talent-analytics.usecase";
import { GetClientAnalyticsUseCase } from "./use-cases/get-client-analytics.usecase";
import { CreateHireRatingUseCase } from "./use-cases/create-hire-rating.usecase";
import { UpdateAnalyticsPreferencesUseCase } from "./use-cases/update-analytics-preferences.usecase";
import { GetAnalyticsPreferencesUseCase } from "./use-cases/get-analytics-preferences.usecase";
import { SendWeeklyAnalyticsSummaryUseCase } from "./use-cases/send-weekly-analytics-summary.usecase";
import { GetSalaryBenchmarkUseCase } from "./use-cases/get-salary-benchmark.usecase";
import { AnalyticsSummaryProcessor } from "@/infrastructure/queue/processors/analytics-summary.processor";
import { WeeklyAnalyticsScheduler } from "@/infrastructure/queue/schedulers/weekly-analytics.scheduler";

const useCases = [
  RecordAnalyticsEventUseCase,
  GetTalentAnalyticsUseCase,
  GetClientAnalyticsUseCase,
  CreateHireRatingUseCase,
  UpdateAnalyticsPreferencesUseCase,
  GetAnalyticsPreferencesUseCase,
  SendWeeklyAnalyticsSummaryUseCase,
  GetSalaryBenchmarkUseCase,
];

@Module({
  imports: [
    InfrastructureModule,
    forwardRef(() => QueueModule),
    BullModule.registerQueue({
      name: QueueName.ANALYTICS,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      },
    }),
  ],
  providers: [...useCases, AnalyticsSummaryProcessor, WeeklyAnalyticsScheduler],
  exports: [...useCases],
})
export class AnalyticsModule {}
