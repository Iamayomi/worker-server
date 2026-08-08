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

@Injectable()
export class RemoveCertificationUseCase {
  private readonly logger = new StructuredLogger(RemoveCertificationUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(
    data: { id: string; userId: string },
  ): Promise<IApiResponse<{ removed: boolean }>> {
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

      await this.certificationRepo.softDeleteById(data.id);

      return ResponseBuilder.success(
        { removed: true },
        "Certification removed successfully",
      );
    } catch (error) {
      this.logger.error("Remove certification failed", error);
      return ResponseBuilder.internalError(
        "Failed to remove certification",
      );
    }
  }
}
