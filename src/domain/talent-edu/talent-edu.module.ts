import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { AddEducationUseCase } from "./use-cases/add-education.usecase";
import { UpdateEducationUseCase } from "./use-cases/update-education.usecase";
import { RemoveEducationUseCase } from "./use-cases/remove-education.usecase";
import { ListEducationUseCase } from "./use-cases/list-education.usecase";

const useCases = [
  AddEducationUseCase,
  UpdateEducationUseCase,
  RemoveEducationUseCase,
  ListEducationUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class TalentEduModule {}
