import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CertificationData } from "../interface/certification.interface";
import { UpdateCertificationDto } from "@/presentation/talent-cert/dto";

@Injectable()
export class UpdateCertificationUseCase {
  private readonly logger = new StructuredLogger(UpdateCertificationUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(
    data: UpdateCertificationDto & { userId: string },
  ): Promise<IApiResponse<CertificationData>> {
    try {
      const talent = await this.talentProfileRepo.findByUserId(data.userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      const entity = await this.certificationRepo.findById(data.id);
      if (!entity) {
        return ResponseBuilder.error(
          createNotFoundError("Certification", "id"),
        );
      }

      const certification = this.certificationRepo.toDomain(entity);
      if (certification.talent_id !== talent.id) {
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
      this.logger.error("Update certification failed", error);
      return ResponseBuilder.internalError(
        "Failed to update certification",
      );
    }
  }
}
