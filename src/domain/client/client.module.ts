import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { GetClientUseCase } from "./use-cases/get-client.usecase";
import { UpdateClientUseCase } from "./use-cases/update-client.usecase";
import { GetClientDashboardUseCase } from "./use-cases/get-client-dashboard.usecase";
import { ClientPolicy } from "./policies/client.policy";

const useCases = [
  GetClientUseCase,
  UpdateClientUseCase,
  GetClientDashboardUseCase,
];

@Module({
  imports: [InfrastructureModule],
  providers: [...useCases, ClientPolicy],
  exports: [...useCases, ClientPolicy],
})
export class ClientModule {}
