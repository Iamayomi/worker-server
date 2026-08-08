import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentProfileRepository } from "@/infrastructure/database/talent-profile/talent-profile.repository";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Certification } from "../entities/certification.entity";
import { CertificationData } from "../interface/certification.interface";
import { AddCertificationDto } from "@/presentation/talent-cert/dto";

@Injectable()
export class AddCertificationUseCase {
  private readonly logger = new StructuredLogger(AddCertificationUseCase.name);

  constructor(
    private readonly talentProfileRepo: TalentProfileRepository,
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(
    data: AddCertificationDto & { userId: string },
  ): Promise<IApiResponse<CertificationData>> {
    try {
      const talent = await this.talentProfileRepo.findByUserId(data.userId);
      if (!talent || !talent.id) {
        return ResponseBuilder.error(
          createNotFoundError("Talent profile", "userId"),
        );
      }

      const certification = Certification.create({
        talent_id: talent.id,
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
      this.logger.error("Add certification failed", error);
      return ResponseBuilder.internalError("Failed to add certification");
    }
  }
}
