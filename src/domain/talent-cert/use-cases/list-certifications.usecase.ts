import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CertificationData } from "../interfaces/certification.interface";

/**
 * ListCertificationsUseCase
 * Handles listing all certification entries for the authenticated talent
 * Returns entries ordered by issue date descending
 */
@Injectable()
export class ListCertificationsUseCase {
  private readonly logger = new StructuredLogger(ListCertificationsUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(data: { userId: string }): Promise<IApiResponse<CertificationData[]>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const list = await this.certificationRepo.findByTalentIdSerialized(profile.id!);

      return ResponseBuilder.success(list, "Certifications retrieved successfully");
    } catch (error) {
      this.logger.error("List certifications failed", error);
      return ResponseBuilder.internalError("Failed to list certifications");
    }
  }
}
