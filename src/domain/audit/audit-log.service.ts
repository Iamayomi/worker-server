import { Injectable } from "@nestjs/common";
import { AuditLog } from "./entities/audit-log.entity";
import { AuditLogRepository } from "@/infrastructure/database/audit-log/audit-log.repository";

@Injectable()
export class AuditLogService {
  constructor(
    private readonly auditLogRepository: AuditLogRepository,
  ) {}

  async log(input: {
    user_id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    metadata?: Record<string, any>;
    ip_address?: string;
    user_agent?: string;
  }): Promise<void> {
    try {
      const auditLog = AuditLog.create(input);
      await this.auditLogRepository.create(auditLog);
    } catch (error) {
      // Audit logging should never throw errors
      console.error("Failed to create audit log:", error);
    }
  }
}
