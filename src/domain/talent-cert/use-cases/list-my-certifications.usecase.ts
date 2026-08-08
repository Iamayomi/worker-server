import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListCertificationsData } from "../interface/certification.interface";

@Injectable()
export class ListMyCertificationsUseCase {
  private readonly logger = new StructuredLogger(ListMyCertificationsUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(
    userId: string,
  ): Promise<IApiResponse<ListCertificationsData>> {
    try {
      const talent = await this.talentProfileRepo.findByUserId(userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      const entities = await this.certificationRepo.listByTalentProfile(
        talent.id,
      );

      return ResponseBuilder.success(
        {
          items: entities.map((entity) =>
            this.certificationRepo.toDomain(entity).toJSON(),
          ),
        },
        "Certifications retrieved successfully",
      );
    } catch (error) {
      this.logger.error("List my certifications failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve certifications",
      );
    }
  }
}
