import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { SavedJobEntity } from "@/infrastructure/database/saved-jobs/saved-job.entity";
import { SavedJobRepository } from "@/infrastructure/database/saved-jobs/saved-job.repository";
import { SaveJobUseCase } from "./use-cases/save-job.usecase";
import { UnsaveJobUseCase } from "./use-cases/unsave-job.usecase";
import { ListSavedJobsUseCase } from "./use-cases/list-saved-jobs.usecase";
import { ListSavedJobIdsUseCase } from "./use-cases/list-saved-job-ids.usecase";

@Module({
  imports: [
    InfrastructureModule,
    TypeOrmModule.forFeature([SavedJobEntity]),
  ],
  providers: [
    SavedJobRepository,
    SaveJobUseCase,
    UnsaveJobUseCase,
    ListSavedJobsUseCase,
    ListSavedJobIdsUseCase,
  ],
  exports: [
    SavedJobRepository,
    SaveJobUseCase,
    UnsaveJobUseCase,
    ListSavedJobsUseCase,
    ListSavedJobIdsUseCase,
  ],
})
export class SavedJobsModule {}
