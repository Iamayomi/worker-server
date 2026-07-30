import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { GetPartnerUseCase } from "./use-cases/get-partner.usecase";
import { UpdatePartnerUseCase } from "./use-cases/update-partner.usecase";
import { GetPartnerDashboardUseCase } from "./use-cases/get-partner-dashboard.usecase";
import { PartnerPolicy } from "./policies/partner.policy";

const useCases = [
  GetPartnerUseCase,
  UpdatePartnerUseCase,
  GetPartnerDashboardUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases, PartnerPolicy],
  exports: [...useCases, PartnerPolicy],
})
export class PartnerModule {}
