import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { AuditRepository } from "@/infrastructure/database/audit/audit.repository";
import { Audit } from "../entities/audit.entity";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { AuditData } from "../interface/audit.interface";
import { AuthMetadata } from "@/domain/auth/interface/auth.interface";
import { CreateAuditDto } from "@/presentation/admin/dto/admin.dto";

@Injectable()
export class CreateAuditUseCase {
  private readonly logger = new StructuredLogger(CreateAuditUseCase.name);

  constructor(private readonly auditRepo: AuditRepository) {}

  async execute(
    data: CreateAuditDto,
    payload?: AuthMetadata,
  ): Promise<IApiResponse<AuditData>> {
    try {
      const entity = Audit.create({
        user_id: data.userId,
        action: data.action as any,
        entity_type: data.entityType,
        entity_id: data.entityId,
        ip_address: payload?.ip_address,
        device_info: payload?.device_info,
      });

      const props = entity.snapshot();

      const saved = await this.auditRepo.create({
        user_id: props.user_id,
        action: props.action,
        entity_type: props.entity_type,
        entity_id: props.entity_id,
        ip_address: props.ip_address,
        device_info: props.device_info,
      });

      this.logger.info("Audit log created", {
        userId: data.userId,
        action: data.action,
      });

      return ResponseBuilder.success(
        this.auditRepo.toDomain(saved).toJSON(),
        "Audit log created successfully",
      );
    } catch (error) {
      this.logger.error("Create audit log failed", error);
      return ResponseBuilder.internalError("Failed to create audit log");
    }
  }
}
