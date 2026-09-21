import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { AnalyticsModule } from "@/domain/analytics/analytics.module";
import { JobAlertsModule } from "@/domain/job-alerts/job-alerts.module";
import { JobRiskModule } from "@/domain/job-risk/job-risk.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { CreateJobUseCase } from "./use-cases/create-job.usecase";
import { UpdateJobUseCase } from "./use-cases/update-job.usecase";
import { DeleteJobUseCase } from "./use-cases/delete-job.usecase";
import { GetJobUseCase } from "./use-cases/get-job.usecase";
import { ListJobsUseCase } from "./use-cases/list-jobs.usecase";
import { ListMyJobsUseCase } from "./use-cases/list-my-jobs.usecase";
import { RecommendJobsUseCase } from "./use-cases/recommend-jobs.usecase";
import { GetJobAnalyticsUseCase } from "./use-cases/get-job-analytics.usecase";
import { ListAllJobsUseCase } from "./use-cases/list-all-jobs.usecase";
import { GetJobAdminUseCase } from "./use-cases/get-job-admin.usecase";
import { DeleteJobAdminUseCase } from "./use-cases/delete-job-admin.usecase";
import { DistributeJobAlertUseCase } from "./use-cases/distribute-job-alert.usecase";
import { BoostJobUseCase } from "./use-cases/boost-job.usecase";
import { UnboostJobUseCase } from "./use-cases/unboost-job.usecase";
import { JobPolicy } from "./policies/job.policy";

const useCases = [
  CreateJobUseCase,
  UpdateJobUseCase,
  DeleteJobUseCase,
  GetJobUseCase,
  ListJobsUseCase,
  ListMyJobsUseCase,
  RecommendJobsUseCase,
  GetJobAnalyticsUseCase,
  ListAllJobsUseCase,
  GetJobAdminUseCase,
  DeleteJobAdminUseCase,
  DistributeJobAlertUseCase,
  BoostJobUseCase,
  UnboostJobUseCase,
];

@Module({
  imports: [
    InfrastructureModule,
    AnalyticsModule,
    JobAlertsModule,
    JobRiskModule,
    SubscriptionModule,
  ],
  providers: [...useCases, JobPolicy, PasswordUtils, OtpUtil],
  exports: [...useCases, JobPolicy],
})
export class JobsModule {}
