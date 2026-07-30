import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CertificationData, CertificationProps } from "../interfaces/certification.interface";
import { UpdateCertificationDto } from "@/presentation/talent/dto/certification/certification.dto";

/**
 * UpdateCertificationUseCase
 * Handles updates to an existing certification entry owned by the talent
 * Validates ownership by matching talent_id before applying changes
 */
@Injectable()
export class UpdateCertificationUseCase {
  private readonly logger = new StructuredLogger(UpdateCertificationUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(
    data: UpdateCertificationDto & { id: string; userId: string },
  ): Promise<IApiResponse<CertificationData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const certification = await this.certificationRepo.findByIdDomain(data.id);
      if (!certification || certification.talent_id !== profile.id) {
        return ResponseBuilder.error(
          createNotFoundError("Certification", "id"),
        );
      }

      const patch: Partial<CertificationProps> = {};
      if (data.name !== undefined) patch.name = data.name;
      if (data.issuer !== undefined) patch.issuer = data.issuer;
      if (data.issueDate !== undefined) patch.issue_date = new Date(data.issueDate);
      if (data.expiryDate !== undefined) patch.expiry_date = new Date(data.expiryDate);
      if (data.credentialUrl !== undefined) patch.credential_url = data.credentialUrl;
      if (data.credentialId !== undefined) patch.credential_id = data.credentialId;
      if (data.description !== undefined) patch.description = data.description;

      const updated = certification.update(patch);
      await this.certificationRepo.save(updated);

      this.logger.info("Certification updated", { id: data.id });

      return ResponseBuilder.success(
        updated.toJSON(),
        "Certification updated successfully",
      );
    } catch (error) {
      this.logger.error("Update certification failed", error);
      return ResponseBuilder.internalError("Failed to update certification");
    }
  }
}
