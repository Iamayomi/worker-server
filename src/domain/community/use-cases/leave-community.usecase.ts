import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { LeaveCommunityData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";

interface LeaveCommunityInput {
  communityId: string;
  userId: string;
}

@Injectable()
export class LeaveCommunityUseCase {
  private readonly logger = new StructuredLogger(LeaveCommunityUseCase.name);

  constructor(private readonly memberRepo: CommunityMemberRepository) {}

  async execute(
    data: LeaveCommunityInput,
  ): Promise<IApiResponse<LeaveCommunityData>> {
    try {
      const membership = await this.memberRepo.findByUserIdAndCommunityId(
        data.userId,
        data.communityId,
      );
      if (!membership)
        return ResponseBuilder.error(createNotFoundError("Membership", "user"));
      await this.memberRepo.delete(membership.id);
      return ResponseBuilder.success(
        { success: true },
        "Left community successfully",
      );
    } catch (error) {
      this.logger.error("Failed to leave community", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to leave community");
    }
  }
}
