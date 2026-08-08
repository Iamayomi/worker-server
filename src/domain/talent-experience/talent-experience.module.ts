import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { WorkExperienceEntity } from "@/infrastructure/database/talent-experience/work-experience.entity";
import { WorkExperienceRepository } from "@/infrastructure/database/talent-experience/work-experience.repository";
import { AddWorkExperienceUseCase } from "./use-cases/add-work-experience.usecase";
import { ListWorkExperiencesUseCase } from "./use-cases/list-work-experiences.usecase";
import { ListMyWorkExperiencesUseCase } from "./use-cases/list-my-work-experiences.usecase";
import { UpdateWorkExperienceUseCase } from "./use-cases/update-work-experience.usecase";
import { RemoveWorkExperienceUseCase } from "./use-cases/remove-work-experience.usecase";
import { AdminAddWorkExperienceUseCase } from "./use-cases/admin-add-work-experience.usecase";
import { AdminUpdateWorkExperienceUseCase } from "./use-cases/admin-update-work-experience.usecase";
import { AdminRemoveWorkExperienceUseCase } from "./use-cases/admin-remove-work-experience.usecase";

const useCases = [
  AddWorkExperienceUseCase,
  ListWorkExperiencesUseCase,
  ListMyWorkExperiencesUseCase,
  UpdateWorkExperienceUseCase,
  RemoveWorkExperienceUseCase,
  AdminAddWorkExperienceUseCase,
  AdminUpdateWorkExperienceUseCase,
  AdminRemoveWorkExperienceUseCase,
];

@Module({
  imports: [InfrastructureModule, TypeOrmModule.forFeature([WorkExperienceEntity])],
  providers: [WorkExperienceRepository, ...useCases],
  exports: [WorkExperienceRepository, ...useCases],
})
export class TalentExperienceModule {}
