import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
  createAlreadyExistsError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  CommunityStatus,
  CommunityVisibility,
  CommunityRole,
  CommunityMemberStatus,
} from "@/common";
import { CommunityMember } from "../entities/community-member.entity";
import { MembershipData } from "../interface/community.interface";

export interface JoinCommunityInput {
  communityId: string;
  userId: string;
}

@Injectable()
export class JoinCommunityUseCase {
  private readonly logger = new StructuredLogger(JoinCommunityUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: JoinCommunityInput,
  ): Promise<IApiResponse<MembershipData>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      if (community.snapshotProps().status !== CommunityStatus.ACTIVE) {
        return ResponseBuilder.error(
          createPermissionDeniedError("This community is not active"),
        );
      }

      const existing = await this.memberRepo.findByCommunityAndUser(
        data.communityId,
        data.userId,
      );
      if (existing) {
        if (existing.status === CommunityMemberStatus.BANNED) {
          return ResponseBuilder.error(
            createPermissionDeniedError("You are banned from this community"),
          );
        }
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Membership",
            "user",
            "You are already a member of this community",
          ),
        );
      }

      if (
        community.snapshotProps().visibility === CommunityVisibility.PRIVATE
      ) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "This is a private community. You can only join by invitation",
          ),
        );
      }

      await this.memberRepo.createFromDomain(
        CommunityMember.create({
          community_id: data.communityId,
          user_id: data.userId,
          role: CommunityRole.MEMBER,
          status: CommunityMemberStatus.ACTIVE,
        }),
      );

      await this.communityRepo.incrementMemberCount(data.communityId, 1);

      const memberCount = await this.memberRepo.countMembers(data.communityId);

      this.logger.info("User joined community", {
        communityId: data.communityId,
        userId: data.userId,
      });

      return ResponseBuilder.success(
        { isMember: true, role: CommunityRole.MEMBER, memberCount },
        "Joined community",
      );
    } catch (error) {
      this.logger.error("Join community failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to join community"),
      );
    }
  }
}
