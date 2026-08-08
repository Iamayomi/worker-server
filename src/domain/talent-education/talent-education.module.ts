import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { EducationEntity } from "@/infrastructure/database/talent-education/education.entity";
import { EducationRepository } from "@/infrastructure/database/talent-education/education.repository";
import { AddEducationUseCase } from "./use-cases/add-education.usecase";
import { ListEducationsUseCase } from "./use-cases/list-educations.usecase";
import { ListMyEducationsUseCase } from "./use-cases/list-my-educations.usecase";
import { UpdateEducationUseCase } from "./use-cases/update-education.usecase";
import { RemoveEducationUseCase } from "./use-cases/remove-education.usecase";
import { AdminAddEducationUseCase } from "./use-cases/admin-add-education.usecase";
import { AdminUpdateEducationUseCase } from "./use-cases/admin-update-education.usecase";
import { AdminRemoveEducationUseCase } from "./use-cases/admin-remove-education.usecase";

const useCases = [
  AddEducationUseCase,
  ListEducationsUseCase,
  ListMyEducationsUseCase,
  UpdateEducationUseCase,
  RemoveEducationUseCase,
  AdminAddEducationUseCase,
  AdminUpdateEducationUseCase,
  AdminRemoveEducationUseCase,
];

@Module({
  imports: [InfrastructureModule, TypeOrmModule.forFeature([EducationEntity])],
  providers: [EducationRepository, ...useCases],
  exports: [EducationRepository, ...useCases],
})
export class TalentEducationModule {}
