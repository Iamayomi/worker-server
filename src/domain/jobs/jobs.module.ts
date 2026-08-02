import { Module } from "@nestjs/common";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { CreateJobUseCase } from "./use-cases/create-job.usecase";
import { UpdateJobUseCase } from "./use-cases/update-job.usecase";
import { DeleteJobUseCase } from "./use-cases/delete-job.usecase";
import { GetJobUseCase } from "./use-cases/get-job.usecase";
import { ListJobsUseCase } from "./use-cases/list-jobs.usecase";
import { ListMyJobsUseCase } from "./use-cases/list-my-jobs.usecase";
import { RecommendJobsUseCase } from "./use-cases/recommend-jobs.usecase";
import { GetJobAnalyticsUseCase } from "./use-cases/get-job-analytics.usecase";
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
];

@Module({
  providers: [...useCases, JobPolicy, PasswordUtils, OtpUtil],
  exports: [...useCases, JobPolicy],
})
export class JobsModule {}
