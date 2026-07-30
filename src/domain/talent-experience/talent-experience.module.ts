import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { AddWorkExperienceUseCase } from "./use-cases/add-work-experience.usecase";
import { UpdateWorkExperienceUseCase } from "./use-cases/update-work-experience.usecase";
import { RemoveWorkExperienceUseCase } from "./use-cases/remove-work-experience.usecase";
import { ListWorkExperiencesUseCase } from "./use-cases/list-work-experiences.usecase";

const useCases = [
  AddWorkExperienceUseCase,
  UpdateWorkExperienceUseCase,
  RemoveWorkExperienceUseCase,
  ListWorkExperiencesUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class TalentExperienceModule {}
