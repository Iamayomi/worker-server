import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CertificationData } from "../interface/certification.interface";
import { AdminUpdateCertificationDto } from "@/presentation/talent-cert/dto";

@Injectable()
export class AdminUpdateCertificationUseCase {
  private readonly logger = new StructuredLogger(
    AdminUpdateCertificationUseCase.name,
  );

  constructor(
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(
    data: AdminUpdateCertificationDto & { id: string },
  ): Promise<IApiResponse<CertificationData>> {
    try {
      const entity = await this.certificationRepo.findById(data.id);
      if (!entity) {
        return ResponseBuilder.error(
          createNotFoundError("Certification", "id"),
        );
      }

      const certification = this.certificationRepo.toDomain(entity);
      if (certification.talent_id !== data.talentProfileId) {
        return ResponseBuilder.error(
          createForbiddenError("Certification", "ownership"),
        );
      }

      const updated = certification.update({
        name: data.name,
        issuer: data.issuer,
        issue_date: data.issueDate ? new Date(data.issueDate) : undefined,
        expiry_date:
          data.expiryDate !== undefined
            ? new Date(data.expiryDate)
            : undefined,
        credential_url: data.credentialUrl,
        credential_id: data.credentialId,
        description: data.description,
      });

      await this.certificationRepo.updateById(
        data.id,
        this.certificationRepo.toPersistence(updated),
      );

      const refreshed = await this.certificationRepo.findById(data.id);

      return ResponseBuilder.success(
        this.certificationRepo.toDomain(refreshed).toJSON(),
        "Certification updated successfully",
      );
    } catch (error) {
      this.logger.error("Admin update certification failed", error);
      return ResponseBuilder.internalError(
        "Failed to update certification",
      );
    }
  }
}
