import { Module } from "@nestjs/common";
import { AnalyticsModule } from "@/domain/analytics/analytics.module";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { GetTalentProfileUseCase } from "./use-cases/get-talent-profile.usecase";
import { UpdateTalentProfileUseCase } from "./use-cases/update-talent-profile.usecase";
import { GetTalentProfileByIdUseCase } from "./use-cases/get-talent-profile-by-id.usecase";
import { UpdateTalentProfileVisibilityUseCase } from "./use-cases/update-talent-profile-visibility.usecase";
import { SearchTalentsUseCase } from "./use-cases/search-talents.usecase";
import { ReachOutUseCase } from "./use-cases/reach-out.usecase";
import { SaveTalentSearchUseCase } from "./use-cases/save-talent-search.usecase";
import { TalentSavedSearchesUseCase } from "./use-cases/talent-saved-searches.usecase";
import { GetTalentSearchAnalyticsUseCase } from "./use-cases/get-talent-search-analytics.usecase";
import { NotifySavedSearchMatchUsecase } from "./use-cases/notify-saved-search-match.usecase";

const useCases = [
  GetTalentProfileUseCase,
  UpdateTalentProfileUseCase,
  GetTalentProfileByIdUseCase,
  UpdateTalentProfileVisibilityUseCase,
  SearchTalentsUseCase,
  ReachOutUseCase,
  SaveTalentSearchUseCase,
  TalentSavedSearchesUseCase,
  GetTalentSearchAnalyticsUseCase,
  NotifySavedSearchMatchUsecase,
];

@Module({
  imports: [AnalyticsModule, InfrastructureModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class TalentProfileModule {}
