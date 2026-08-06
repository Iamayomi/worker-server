import { Module } from "@nestjs/common";
import { AnalyticsModule } from "@/domain/analytics/analytics.module";
import { GetTalentProfileUseCase } from "./use-cases/get-talent-profile.usecase";
import { UpdateTalentProfileUseCase } from "./use-cases/update-talent-profile.usecase";
import { GetTalentProfileByIdUseCase } from "./use-cases/get-talent-profile-by-id.usecase";
import { UpdateTalentProfileVisibilityUseCase } from "./use-cases/update-talent-profile-visibility.usecase";

const useCases = [
  GetTalentProfileUseCase,
  UpdateTalentProfileUseCase,
  GetTalentProfileByIdUseCase,
  UpdateTalentProfileVisibilityUseCase,
];

@Module({
  imports: [AnalyticsModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class TalentProfileModule {}
