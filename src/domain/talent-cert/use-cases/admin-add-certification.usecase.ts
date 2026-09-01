import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Certification } from "../entities/certification.entity";
import { CertificationData } from "../interface/certification.interface";
import { AdminAddCertificationDto } from "@/presentation/talent-cert/dto";

@Injectable()
export class AdminAddCertificationUseCase {
  private readonly logger = new StructuredLogger(
    AdminAddCertificationUseCase.name,
  );

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(
    data: AdminAddCertificationDto,
  ): Promise<IApiResponse<CertificationData>> {
    try {
      const talent = await this.talentProfileRepo.findById(
        data.talentProfileId,
      );
      if (!talent) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "id"),
        );
      }

      const certification = Certification.create({
        talent_id: data.talentProfileId,
        name: data.name,
        issuer: data.issuer,
        issue_date: new Date(data.issueDate),
        expiry_date: data.expiryDate ? new Date(data.expiryDate) : undefined,
        credential_url: data.credentialUrl,
        credential_id: data.credentialId,
        description: data.description,
      });

      const created = await this.certificationRepo.create(
        this.certificationRepo.toPersistence(certification),
      );

      return ResponseBuilder.success(
        this.certificationRepo.toDomain(created).toJSON(),
        "Certification added successfully",
      );
    } catch (error) {
      this.logger.error("Admin add certification failed", error);
      return ResponseBuilder.internalError("Failed to add certification");
    }
  }
}
