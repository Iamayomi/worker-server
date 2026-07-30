import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { AddCertificationUseCase } from "./use-cases/add-certification.usecase";
import { UpdateCertificationUseCase } from "./use-cases/update-certification.usecase";
import { RemoveCertificationUseCase } from "./use-cases/remove-certification.usecase";
import { ListCertificationsUseCase } from "./use-cases/list-certifications.usecase";

const useCases = [
  AddCertificationUseCase,
  UpdateCertificationUseCase,
  RemoveCertificationUseCase,
  ListCertificationsUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases],
  exports: [...useCases],
})
export class TalentCertModule {}
