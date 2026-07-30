import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { ApplyJobUseCase } from "./use-cases/apply-job.usecase";
import { UpdateApplicationStatusUseCase } from "./use-cases/update-application-status.usecase";
import { ListApplicationsUseCase } from "./use-cases/list-applications.usecase";
import { GetApplicationUseCase } from "./use-cases/get-application.usecase";
import { WithdrawApplicationUseCase } from "./use-cases/withdraw-application.usecase";
import { ApplicationPolicy } from "./policies/application.policy";

const useCases = [
  ApplyJobUseCase,
  UpdateApplicationStatusUseCase,
  ListApplicationsUseCase,
  GetApplicationUseCase,
  WithdrawApplicationUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases, ApplicationPolicy],
  exports: [...useCases, ApplicationPolicy],
})
export class ApplicationsModule {}
