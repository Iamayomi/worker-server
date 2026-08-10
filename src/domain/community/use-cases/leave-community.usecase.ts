import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createInternalError,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { MembershipData } from "../interface/community.interface";

export interface LeaveCommunityInput {
  communityId: string;
  userId: string;
}

@Injectable()
export class LeaveCommunityUseCase {
  private readonly logger = new StructuredLogger(LeaveCommunityUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: LeaveCommunityInput,
  ): Promise<IApiResponse<MembershipData>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      const membership = await this.memberRepo.findByCommunityAndUser(
        data.communityId,
        data.userId,
      );
      if (!membership) {
        return ResponseBuilder.error(createNotFoundError("Membership", "user"));
      }

      if (community.snapshotProps().owner_id === data.userId) {
        return ResponseBuilder.error(
          createBadRequestError(
            "Community owner cannot leave. Transfer ownership or delete the community first",
          ),
        );
      }

      await this.memberRepo.removeByCommunityAndUser(
        data.communityId,
        data.userId,
      );
      await this.communityRepo.incrementMemberCount(data.communityId, -1);

      const memberCount = await this.memberRepo.countMembers(data.communityId);

      this.logger.info("User left community", {
        communityId: data.communityId,
        userId: data.userId,
      });

      return ResponseBuilder.success(
        { isMember: false, memberCount },
        "Left community",
      );
    } catch (error) {
      this.logger.error("Leave community failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to leave community"),
      );
    }
  }
}
