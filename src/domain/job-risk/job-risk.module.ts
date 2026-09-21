import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { JobRiskPolicy } from "./policies/job-risk-policy";
import { ListFlaggedJobsUseCase } from "./use-cases/list-flagged-jobs.usecase";
import { GetJobRiskUseCase } from "./use-cases/get-job-risk.usecase";
import { ReviewJobRiskUseCase } from "./use-cases/review-job-risk.usecase";
import { RecheckJobRiskUseCase } from "./use-cases/recheck-job-risk.usecase";
import { GetRiskStatsUseCase } from "./use-cases/get-risk-stats.usecase";

const useCases = [
  ListFlaggedJobsUseCase,
  GetJobRiskUseCase,
  ReviewJobRiskUseCase,
  RecheckJobRiskUseCase,
  GetRiskStatsUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [JobRiskPolicy, ...useCases],
  exports: [JobRiskPolicy, ...useCases],
})
export class JobRiskModule {}
