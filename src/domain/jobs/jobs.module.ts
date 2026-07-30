import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { CreateJobUseCase } from "./use-cases/create-job.usecase";
import { UpdateJobUseCase } from "./use-cases/update-job.usecase";
import { DeleteJobUseCase } from "./use-cases/delete-job.usecase";
import { GetJobUseCase } from "./use-cases/get-job.usecase";
import { ListJobsUseCase } from "./use-cases/list-jobs.usecase";
import { RecommendJobsUseCase } from "./use-cases/recommend-jobs.usecase";
import { JobPolicy } from "./policies/job.policy";

const useCases = [
  CreateJobUseCase,
  UpdateJobUseCase,
  DeleteJobUseCase,
  GetJobUseCase,
  ListJobsUseCase,
  RecommendJobsUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases, JobPolicy],
  exports: [...useCases, JobPolicy],
})
export class JobsModule {}
