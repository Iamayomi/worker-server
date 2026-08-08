import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createForbiddenError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

@Injectable()
export class AdminRemoveCertificationUseCase {
  private readonly logger = new StructuredLogger(
    AdminRemoveCertificationUseCase.name,
  );

  constructor(
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(
    data: { id: string; talentProfileId: string },
  ): Promise<IApiResponse<{ removed: boolean }>> {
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

      await this.certificationRepo.softDeleteById(data.id);

      return ResponseBuilder.success(
        { removed: true },
        "Certification removed successfully",
      );
    } catch (error) {
      this.logger.error("Admin remove certification failed", error);
      return ResponseBuilder.internalError(
        "Failed to remove certification",
      );
    }
  }
}
