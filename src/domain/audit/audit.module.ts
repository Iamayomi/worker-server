import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuditLogEntity } from "@/infrastructure/database/audit-log/audit-log.entity";
import { AuditLogRepository } from "@/infrastructure/database/audit-log/audit-log.repository";
import { AuditLogService } from "./audit-log.service";

@Module({
  imports: [TypeOrmModule.forFeature([AuditLogEntity])],
  providers: [
    AuditLogRepository,
    AuditLogService,
  ],
  exports: [AuditLogService],
})
export class AuditModule {}
