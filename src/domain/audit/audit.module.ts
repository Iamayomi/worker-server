import { Module } from "@nestjs/common";
import { InfrastructureModule } from "@/infrastructure/infrastructure.module";
import { QueryAuditUseCase } from "./use-cases/query-audit.usecase";
import { CreateAuditUseCase } from "./use-cases/create-audit.usecase";

@Module({
  imports: [InfrastructureModule],
  providers: [QueryAuditUseCase, CreateAuditUseCase],
  exports: [QueryAuditUseCase, CreateAuditUseCase],
})
export class AuditModule {}
