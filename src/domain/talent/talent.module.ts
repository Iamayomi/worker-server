import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { TalentExperienceModule } from "@/domain/talent-experience/talent-experience.module";
import { TalentEduModule } from "@/domain/talent-edu/talent-edu.module";
import { TalentCertModule } from "@/domain/talent-cert/talent-cert.module";
import { TalentResumeModule } from "@/domain/talent-resume/talent-resume.module";
import { GetTalentUseCase } from "./use-cases/get-talent.usecase";
import { UpdateTalentUseCase } from "./use-cases/update-talent.usecase";
import { GetPublicTalentUseCase } from "./use-cases/get-public-talent.usecase";
import { GetTalentDashboardUseCase } from "./use-cases/get-talent-dashboard.usecase";
import { TalentPolicy } from "./policies/talent.policy";

const talentUseCases = [
  GetTalentUseCase,
  UpdateTalentUseCase,
  GetPublicTalentUseCase,
  GetTalentDashboardUseCase,
];

@Module({
  imports: [
    InfrastructureModule,
    TalentExperienceModule,
    TalentEduModule,
    TalentCertModule,
    TalentResumeModule,
  ],
  providers: [...talentUseCases, TalentPolicy],
  exports: [
    ...talentUseCases,
    TalentPolicy,
    TalentExperienceModule,
    TalentEduModule,
    TalentCertModule,
    TalentResumeModule,
  ],
})
export class TalentModule {}
