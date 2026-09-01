import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { JobAlert } from "@/infrastructure/database/job-alerts/job-alert.entity";
import { JobAlertRepository } from "@/infrastructure/database/job-alerts/job-alert.repository";
import { CreateJobAlertUseCase } from "./use-cases/create-job-alert.usecase";
import { ListJobAlertsUseCase } from "./use-cases/list-job-alerts.usecase";
import { UpdateJobAlertUseCase } from "./use-cases/update-job-alert.usecase";
import { DeleteJobAlertUseCase } from "./use-cases/delete-job-alert.usecase";
import { JobAlertMatcher } from "./job-alert-matcher.service";

const useCases = [
  CreateJobAlertUseCase,
  ListJobAlertsUseCase,
  UpdateJobAlertUseCase,
  DeleteJobAlertUseCase,
];

@Module({
  imports: [InfrastructureModule, TypeOrmModule.forFeature([JobAlert])],
  providers: [JobAlertRepository, ...useCases, JobAlertMatcher],
  exports: [...useCases, JobAlertMatcher, JobAlertRepository],
})
export class JobAlertsModule {}
