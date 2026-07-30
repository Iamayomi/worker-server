import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PartnerRepository } from "@/infrastructure/database/partner/partner.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { PartnerData } from "../interface/partner.interface";

/**
 * GetPartnerUseCase
 * Handles retrieval of the authenticated partner's profile
 * Looks up the partner profile by userId from the auth context
 */
@Injectable()
export class GetPartnerUseCase {
  private readonly logger = new StructuredLogger(GetPartnerUseCase.name);

  constructor(private readonly partnerRepo: PartnerRepository) {}

  async execute(data: { userId: string }): Promise<IApiResponse<PartnerData>> {
    try {
      const profile = await this.partnerRepo.findByUserId(data.userId);
      if (!profile) {
        return ResponseBuilder.error(createNotFoundError("Partner", "userId"));
      }
      return ResponseBuilder.success(
        profile.toJSON(),
        "Partner profile retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get partner profile failed", error);
      return ResponseBuilder.internalError(
        "Failed to retrieve partner profile",
      );
    }
  }
}
