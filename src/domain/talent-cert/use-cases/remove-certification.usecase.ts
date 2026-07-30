import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

/**
 * RemoveCertificationUseCase
 * Handles deletion of a certification entry owned by the talent
 * Validates ownership before performing the delete operation
 */
@Injectable()
export class RemoveCertificationUseCase {
  private readonly logger = new StructuredLogger(RemoveCertificationUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(data: { id: string; userId: string }): Promise<IApiResponse<null>> {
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

      await this.certificationRepo.delete(data.id);

      this.logger.info("Certification removed", { id: data.id });

      return ResponseBuilder.success(null, "Certification removed successfully");
    } catch (error) {
      this.logger.error("Remove certification failed", error);
      return ResponseBuilder.internalError("Failed to remove certification");
    }
  }
}
