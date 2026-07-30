import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PartnerRepository } from "@/infrastructure/database/partner/partner.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  PartnerData,
  PartnerProps,
} from "../interface/partner.interface";
import { UpdatePartnerDto } from "@/presentation/partner/dto/partner.dto";

/**
 * UpdatePartnerUseCase
 * Handles updating the authenticated partner's profile fields
 * Applies partial updates to the partner entity and persists changes
 */
@Injectable()
export class UpdatePartnerUseCase {
  private readonly logger = new StructuredLogger(
    UpdatePartnerUseCase.name,
  );

  constructor(
    private readonly partnerRepo: PartnerRepository,
  ) {}

  async execute(
    data: UpdatePartnerDto & { userId: string },
  ): Promise<IApiResponse<PartnerData>> {
    try {
      const profile = await this.partnerRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError("Partner", "userId"),
        );
      }

      const patch: Partial<PartnerProps> = {};
      if (data.organizationName !== undefined)
        patch.organization_name = data.organizationName;
      if (data.partnerType !== undefined) patch.partner_type = data.partnerType;
      if (data.website !== undefined) patch.website = data.website;
      if (data.country !== undefined) patch.country = data.country;
      if (data.description !== undefined) patch.description = data.description;
      if (data.logoUrl !== undefined) patch.logo_url = data.logoUrl;
      if (data.contactFirstName !== undefined)
        patch.contact_first_name = data.contactFirstName;
      if (data.contactLastName !== undefined)
        patch.contact_last_name = data.contactLastName;
      if (data.phone !== undefined) patch.phone = data.phone;

      const updated = profile.update(patch);
      const saved = await this.partnerRepo.save(updated);
      return ResponseBuilder.success(
        saved.toJSON(),
        "Partner profile updated successfully",
      );
    } catch (error) {
      this.logger.error("Update partner profile failed", error);
      return ResponseBuilder.internalError("Failed to update partner profile");
    }
  }
}
