import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { CertificationEntity } from "@/infrastructure/database/talent-cert/certification.entity";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import { AddCertificationUseCase } from "./use-cases/add-certification.usecase";
import { ListCertificationsUseCase } from "./use-cases/list-certifications.usecase";
import { ListMyCertificationsUseCase } from "./use-cases/list-my-certifications.usecase";
import { UpdateCertificationUseCase } from "./use-cases/update-certification.usecase";
import { RemoveCertificationUseCase } from "./use-cases/remove-certification.usecase";
import { AdminAddCertificationUseCase } from "./use-cases/admin-add-certification.usecase";
import { AdminUpdateCertificationUseCase } from "./use-cases/admin-update-certification.usecase";
import { AdminRemoveCertificationUseCase } from "./use-cases/admin-remove-certification.usecase";

const useCases = [
  AddCertificationUseCase,
  ListCertificationsUseCase,
  ListMyCertificationsUseCase,
  UpdateCertificationUseCase,
  RemoveCertificationUseCase,
  AdminAddCertificationUseCase,
  AdminUpdateCertificationUseCase,
  AdminRemoveCertificationUseCase,
];

@Module({
  imports: [
    InfrastructureModule,
    TypeOrmModule.forFeature([CertificationEntity]),
  ],
  providers: [CertificationRepository, ...useCases],
  exports: [CertificationRepository, ...useCases],
})
export class TalentCertModule {}
