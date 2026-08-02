import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { PasswordUtils } from "@/common/utils/password.utils";
import { OtpUtil } from "@/common/utils/otp.util";
import { ApplicationEntity } from "@/infrastructure/database/applications/application.entity";
import { ApplicationEventEntity } from "@/infrastructure/database/applications/application-event.entity";
import { ApplicationRepository } from "@/infrastructure/database/applications/application.repository";
import { ApplicationPolicy } from "./policies/application.policy";
import { ApplicationViewService } from "./policies/application.policy";
import { ApplyJobUseCase } from "./use-cases/apply-job.usecase";
import { GetApplicationUseCase } from "./use-cases/get-application.usecase";
import { ListApplicationsUseCase } from "./use-cases/list-applications.usecase";
import { UpdateApplicationStatusUseCase } from "./use-cases/update-application-status.usecase";

@Module({
  imports: [
    InfrastructureModule,
    TypeOrmModule.forFeature([ApplicationEntity, ApplicationEventEntity]),
  ],
  providers: [
    ApplicationRepository,
    ApplicationPolicy,
    ApplicationViewService,
    ApplyJobUseCase,
    GetApplicationUseCase,
    ListApplicationsUseCase,
    UpdateApplicationStatusUseCase,
    PasswordUtils,
    OtpUtil,
  ],
  exports: [
    ApplicationRepository,
    ApplicationPolicy,
    ApplicationViewService,
    ApplyJobUseCase,
    GetApplicationUseCase,
    ListApplicationsUseCase,
    UpdateApplicationStatusUseCase,
  ],
})
export class ApplicationsModule {}
