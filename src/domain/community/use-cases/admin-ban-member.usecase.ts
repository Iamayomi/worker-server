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
import { CommunityMemberStatus } from "@/common";
import { MembershipData } from "../interface/community.interface";

export interface AdminBanMemberInput {
  communityId: string;
  userId: string;
}

@Injectable()
export class AdminBanMemberUseCase {
  private readonly logger = new StructuredLogger(AdminBanMemberUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: AdminBanMemberInput,
  ): Promise<IApiResponse<MembershipData>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      if (community.snapshotProps().owner_id === data.userId) {
        return ResponseBuilder.error(
          createBadRequestError("The community owner cannot be banned"),
        );
      }

      const member = await this.memberRepo.findByCommunityAndUser(
        data.communityId,
        data.userId,
      );
      if (!member) {
        return ResponseBuilder.error(createNotFoundError("Member", "user"));
      }

      if (member.status === CommunityMemberStatus.BANNED) {
        return ResponseBuilder.error(
          createBadRequestError("This member is already banned"),
        );
      }

      await this.memberRepo.setStatus(
        data.communityId,
        data.userId,
        CommunityMemberStatus.BANNED,
      );
      await this.communityRepo.incrementMemberCount(data.communityId, -1);

      const memberCount = await this.memberRepo.countMembers(data.communityId);

      this.logger.info("Member banned by admin", {
        communityId: data.communityId,
        userId: data.userId,
      });

      return ResponseBuilder.success(
        { isMember: false, memberCount },
        "Member banned",
      );
    } catch (error) {
      this.logger.error("Admin ban member failed", error);
      return ResponseBuilder.error(createInternalError("Failed to ban member"));
    }
  }
}
