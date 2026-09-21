import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { SaveJobUseCase } from "./use-cases/save-job.usecase";
import { UnsaveJobUseCase } from "./use-cases/unsave-job.usecase";
import { ListSavedJobsUseCase } from "./use-cases/list-saved-jobs.usecase";
import { ListSavedJobIdsUseCase } from "./use-cases/list-saved-job-ids.usecase";

@Module({
  imports: [InfrastructureModule],
  providers: [
    SaveJobUseCase,
    UnsaveJobUseCase,
    ListSavedJobsUseCase,
    ListSavedJobIdsUseCase,
  ],
  exports: [
    SaveJobUseCase,
    UnsaveJobUseCase,
    ListSavedJobsUseCase,
    ListSavedJobIdsUseCase,
  ],
})
export class SavedJobsModule {}
