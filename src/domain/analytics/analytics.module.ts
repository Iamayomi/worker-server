import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { BullModule } from "@nestjs/bullmq";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { QueueName } from "@/common";
import {
  AnalyticsEventEntity,
  AnalyticsEventRepository,
} from "@/infrastructure/database/analytics";
import {
  HireRatingEntity,
  HireRatingRepository,
} from "@/infrastructure/database/hire-rating";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { JobRepository } from "@/infrastructure/database/jobs/job.repository";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { UserRepository } from "@/infrastructure/database/user/user.repository";
import { RecordAnalyticsEventUseCase } from "./use-cases/record-analytics-event.usecase";
import { GetTalentAnalyticsUseCase } from "./use-cases/get-talent-analytics.usecase";
import { GetClientAnalyticsUseCase } from "./use-cases/get-client-analytics.usecase";
import { CreateHireRatingUseCase } from "./use-cases/create-hire-rating.usecase";
import { UpdateAnalyticsPreferencesUseCase } from "./use-cases/update-analytics-preferences.usecase";
import { GetAnalyticsPreferencesUseCase } from "./use-cases/get-analytics-preferences.usecase";
import { SendWeeklyAnalyticsSummaryUseCase } from "./use-cases/send-weekly-analytics-summary.usecase";
import { AnalyticsSummaryProcessor } from "./analytics-summary.processor";
import { WeeklyAnalyticsScheduler } from "./weekly-analytics.scheduler";

const useCases = [
  RecordAnalyticsEventUseCase,
  GetTalentAnalyticsUseCase,
  GetClientAnalyticsUseCase,
  CreateHireRatingUseCase,
  UpdateAnalyticsPreferencesUseCase,
  GetAnalyticsPreferencesUseCase,
  SendWeeklyAnalyticsSummaryUseCase,
];

@Module({
  imports: [
    InfrastructureModule,
    TypeOrmModule.forFeature([AnalyticsEventEntity, HireRatingEntity]),
    BullModule.registerQueue({
      name: QueueName.ANALYTICS,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 1000 },
        removeOnComplete: 100,
        removeOnFail: 1000,
      },
    }),
  ],
  providers: [
    ...useCases,
    AnalyticsSummaryProcessor,
    WeeklyAnalyticsScheduler,
    AnalyticsEventRepository,
    HireRatingRepository,
    TalentProfileRepository,
    ClientProfileRepository,
    JobRepository,
    ApplicationRepository,
    UserRepository,
  ],
  exports: [
    ...useCases,
    AnalyticsEventRepository,
    HireRatingRepository,
    TalentProfileRepository,
    ClientProfileRepository,
    JobRepository,
    ApplicationRepository,
    UserRepository,
  ],
})
export class AnalyticsModule {}
