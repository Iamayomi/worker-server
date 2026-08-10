import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CommunityStatus } from "@/common";
import { CommunityResponseData } from "../interface/community.interface";

export interface AdminUpdateCommunityStatusInput {
  communityId: string;
  status: CommunityStatus;
}

@Injectable()
export class AdminUpdateCommunityStatusUseCase {
  private readonly logger = new StructuredLogger(
    AdminUpdateCommunityStatusUseCase.name,
  );

  constructor(private readonly communityRepo: CommunityRepository) {}

  async execute(
    data: AdminUpdateCommunityStatusInput,
  ): Promise<IApiResponse<CommunityResponseData>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      const updated = await this.communityRepo.saveDomain(
        community.update({ status: data.status }),
      );

      this.logger.info("Community status updated by admin", {
        communityId: data.communityId,
        status: data.status,
      });

      return ResponseBuilder.success(
        { community: updated.toData() },
        "Community status updated",
      );
    } catch (error) {
      this.logger.error("Admin update community status failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to update community status"),
      );
    }
  }
}
