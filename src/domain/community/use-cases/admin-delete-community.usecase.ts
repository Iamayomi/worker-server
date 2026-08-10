import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface AdminDeleteCommunityInput {
  communityId: string;
}

@Injectable()
export class AdminDeleteCommunityUseCase {
  private readonly logger = new StructuredLogger(
    AdminDeleteCommunityUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: AdminDeleteCommunityInput,
  ): Promise<IApiResponse<{ message: string }>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      await this.communityRepo.softDeleteById(data.communityId);
      await this.memberRepo.removeByCommunityId(data.communityId);

      this.logger.info("Community deleted by admin", {
        communityId: data.communityId,
      });

      return ResponseBuilder.success(
        { message: "Community deleted" },
        "Community deleted",
      );
    } catch (error) {
      this.logger.error("Admin delete community failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to delete community"),
      );
    }
  }
}
