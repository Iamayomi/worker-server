import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { JobRiskAssessment } from "@/infrastructure/database/job-risk-assessment/job-risk-assessment.entity";
import { JobRiskAssessmentRepository } from "@/infrastructure/database/job-risk-assessment/job-risk-assessment.repository";
import { JobRiskEngine } from "./job-risk-engine.service";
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
  imports: [
    InfrastructureModule,
    TypeOrmModule.forFeature([JobRiskAssessment]),
  ],
  providers: [JobRiskAssessmentRepository, JobRiskEngine, ...useCases],
  exports: [JobRiskAssessmentRepository, JobRiskEngine, ...useCases],
})
export class JobRiskModule {}
