import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ClientProfileRepository } from "@/infrastructure/database/client-profile/client-profile.repository";
import { ReviewClientVerificationDto } from "@/presentation/client-profile/dto";
import { ClientProfileData } from "../interface/client-profile.interface";

/**
 * ReviewClientVerificationUseCase
 * Lets an admin set a client profile's verification status (verified/rejected).
 * A verified client gets a verification badge on their public profile.
 */
@Injectable()
export class ReviewClientVerificationUseCase {
  private readonly logger = new StructuredLogger(
    ReviewClientVerificationUseCase.name,
  );

  constructor(private readonly clientProfileRepo: ClientProfileRepository) {}

  async execute(
    dto: ReviewClientVerificationDto,
    reviewedBy?: string,
  ): Promise<IApiResponse<ClientProfileData>> {
    try {
      const profile = await this.clientProfileRepo.findByUserId(dto.userId);
      if (!profile) {
        return ResponseBuilder.error(
          createNotFoundError(
            "Client profile",
            "user_id",
            "Client profile not found",
          ),
        );
      }

      const updated = await this.clientProfileRepo.save(
        profile.update({ verification_status: dto.decision }),
      );

      this.logger.info("Client verification reviewed", {
        userId: dto.userId,
        verification_status: dto.decision,
        reviewed_by: reviewedBy || "system",
      });

      return ResponseBuilder.success(
        updated.toJSON(),
        "Client verification updated successfully",
      );
    } catch (error) {
      this.logger.error("Client verification review failed", error);
      return ResponseBuilder.internalError(
        "Failed to review client verification",
      );
    }
  }
}
