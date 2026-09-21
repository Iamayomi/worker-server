import { Module } from "@nestjs/common";
import { AnalyticsModule } from "@/domain/analytics/analytics.module";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { SubscriptionModule } from "@/domain/subscription/subscription.module";
import { GetTalentProfileUseCase } from "./use-cases/get-talent-profile.usecase";
import { UpdateTalentProfileUseCase } from "./use-cases/update-talent-profile.usecase";
import { GetTalentProfileByIdUseCase } from "./use-cases/get-talent-profile-by-id.usecase";
import { UpdateTalentProfileVisibilityUseCase } from "./use-cases/update-talent-profile-visibility.usecase";
import { GetTalentSearchAnalyticsUseCase } from "./use-cases/get-talent-search-analytics.usecase";

const useCases = [
  GetTalentProfileUseCase,
  UpdateTalentProfileUseCase,
  GetTalentProfileByIdUseCase,
  UpdateTalentProfileVisibilityUseCase,
  GetTalentSearchAnalyticsUseCase,
];

@Module({
  imports: [AnalyticsModule, InfrastructureModule, SubscriptionModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class TalentProfileModule {}
