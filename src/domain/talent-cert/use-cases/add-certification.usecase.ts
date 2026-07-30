import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { TalentRepository } from "@/infrastructure/database/talent/talent.repository";
import { CertificationRepository } from "@/infrastructure/database/talent-cert/certification.repository";
import { Certification } from "../entities/certification.entity";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CertificationData } from "../interfaces/certification.interface";
import { CreateCertificationDto } from "@/presentation/talent/dto/certification/certification.dto";

/**
 * AddCertificationUseCase
 * Handles creation of a new certification entry for the authenticated talent
 * Verifies talent profile exists before creating the record
 */
@Injectable()
export class AddCertificationUseCase {
  private readonly logger = new StructuredLogger(AddCertificationUseCase.name);

  constructor(
    private readonly talentRepo: TalentRepository,
    private readonly certificationRepo: CertificationRepository,
  ) {}

  async execute(
    data: CreateCertificationDto & { userId: string },
  ): Promise<IApiResponse<CertificationData>> {
    try {
      const profile = await this.talentRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Talent", "userId"),
        );
      }

      const entity = Certification.create({
        talent_id: profile.id!,
        name: data.name,
        issuer: data.issuer,
        issue_date: new Date(data.issueDate),
        expiry_date: data.expiryDate ? new Date(data.expiryDate) : undefined,
        credential_url: data.credentialUrl,
        credential_id: data.credentialId,
        description: data.description,
      });

      const props = entity.snapshot();
      const saved = await this.certificationRepo.create({
        talent_id: props.talent_id,
        name: props.name,
        issuer: props.issuer,
        issue_date: props.issue_date,
        expiry_date: props.expiry_date,
        credential_url: props.credential_url,
        credential_id: props.credential_id,
        description: props.description,
      });

      this.logger.info("Certification added", {
        profileId: profile.id,
        name: data.name,
      });

      return ResponseBuilder.success(
        this.certificationRepo.toDomain(saved).toJSON(),
        "Certification added successfully",
      );
    } catch (error) {
      this.logger.error("Add certification failed", error);
      return ResponseBuilder.internalError("Failed to add certification");
    }
  }
}
