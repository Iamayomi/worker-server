import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { CreateJobAlertUseCase } from "./use-cases/create-job-alert.usecase";
import { ListJobAlertsUseCase } from "./use-cases/list-job-alerts.usecase";
import { UpdateJobAlertUseCase } from "./use-cases/update-job-alert.usecase";
import { DeleteJobAlertUseCase } from "./use-cases/delete-job-alert.usecase";
import { JobAlertPolicy } from "./policies/job-alert-policy";

const useCases = [
  CreateJobAlertUseCase,
  ListJobAlertsUseCase,
  UpdateJobAlertUseCase,
  DeleteJobAlertUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases, JobAlertPolicy],
  exports: [...useCases, JobAlertPolicy],
})
export class JobAlertsModule {}
