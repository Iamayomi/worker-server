import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListCertificationsData } from "../interface/certification.interface";

@Injectable()
export class ListCertificationsUseCase {
  private readonly logger = new StructuredLogger(ListCertificationsUseCase.name);

  constructor(
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(
    talentProfileId: string,
  ): Promise<IApiResponse<ListCertificationsData>> {
    try {
      const entities = await this.certificationRepo.listByTalentProfile(
        talentProfileId,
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
      this.logger.error("List certifications failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve certifications",
      );
    }
  }
}
