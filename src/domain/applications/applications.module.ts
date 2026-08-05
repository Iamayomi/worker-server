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
import { ListAllApplicationsUseCase } from "./use-cases/list-all-applications.usecase";
import { GetApplicationAnalyticsUseCase } from "./use-cases/get-application-analytics.usecase";
import { UpdateApplicationStatusUseCase } from "./use-cases/update-application-status.usecase";
import { DeleteApplicationAdminUseCase } from "./use-cases/delete-application-admin.usecase";
import { GetApplicationAdminUseCase } from "./use-cases/get-application-admin.usecase";
import { UpdateApplicationStatusAdminUseCase } from "./use-cases/update-application-status-admin.usecase";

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
    ListAllApplicationsUseCase,
    GetApplicationAnalyticsUseCase,
    UpdateApplicationStatusUseCase,
    DeleteApplicationAdminUseCase,
    GetApplicationAdminUseCase,
    UpdateApplicationStatusAdminUseCase,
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
    ListAllApplicationsUseCase,
    GetApplicationAnalyticsUseCase,
    UpdateApplicationStatusUseCase,
    DeleteApplicationAdminUseCase,
    GetApplicationAdminUseCase,
    UpdateApplicationStatusAdminUseCase,
  ],
})
export class ApplicationsModule {}
