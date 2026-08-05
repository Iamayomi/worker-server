import { Injectable } from "@nestjs/common";
import { ReferralStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ReferralRepository } from "@/infrastructure/database/referral/referral.repository";
import { ResponseBuilder } from "@/common/responses";
import { createNotFoundError } from "@/common/responses/error.definition";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  ReferralIdParamDto,
  UpdateReferralStatusBodyDto,
} from "@/presentation/referral/dto";
import { UpdateReferralStatusData } from "../interface/referral.interface";

/**
 * UpdateReferralStatusUseCase
 * Updates a referral's status (pending/active/completed/cancelled) and
 * optionally appends a note. Restricted to super admins.
 */
@Injectable()
export class UpdateReferralStatusUseCase {
  private readonly logger = new StructuredLogger(
    UpdateReferralStatusUseCase.name,
  );

  constructor(private readonly referralRepo: ReferralRepository) {}

  async execute(
    referralId: string,
    data: UpdateReferralStatusBodyDto,
  ): Promise<IApiResponse<UpdateReferralStatusData>> {
    try {
      const existing = await this.referralRepo.findById(referralId);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Referral", "id"));
      }

      const updates: {
        status?: ReferralStatus;
        notes?: string;
      } = {};
      if (data.status !== undefined) {
        updates.status = data.status;
      }
      if (data.note !== undefined) {
        updates.notes = data.note
          ? existing.notes
            ? `${existing.notes}\n${data.note}`
            : data.note
          : existing.notes;
      }

      if (Object.keys(updates).length === 0) {
        return ResponseBuilder.error("Nothing to update");
      }

      await this.referralRepo.update(referralId, updates);
      this.logger.info("Referral status updated", {
        referralId,
        ...updates,
      });

      return ResponseBuilder.success(
        {
          referral: {
            id: referralId,
            status: updates.status ?? existing.status,
          },
        },
        "Referral updated successfully",
      );
    } catch (error) {
      this.logger.error("Update referral status failed", error);
      return ResponseBuilder.internalError("Failed to update referral");
    }
  }
}
