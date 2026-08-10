import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import {
  ResponseBuilder,
  createBadRequestError,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CommunityRole, UserRole, CommunityMemberStatus } from "@/common";
import { MembershipData } from "../interface/community.interface";

export interface BanMemberInput {
  communityId: string;
  userId: string;
  actorId: string;
  roles?: string[];
}

@Injectable()
export class BanMemberUseCase {
  private readonly logger = new StructuredLogger(BanMemberUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(data: BanMemberInput): Promise<IApiResponse<MembershipData>> {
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

      const isStaff =
        data.roles?.includes(UserRole.SUPER_ADMIN) ||
        data.roles?.includes(UserRole.ADMIN) ||
        false;

      if (!isStaff) {
        const actorMembership = await this.memberRepo.findByCommunityAndUser(
          data.communityId,
          data.actorId,
        );
        const canManage =
          actorMembership?.status === CommunityMemberStatus.ACTIVE &&
          actorMembership.role === CommunityRole.ADMIN;
        if (!canManage) {
          return ResponseBuilder.error(
            createPermissionDeniedError(
              "Only community admins can ban members",
            ),
          );
        }
      }

      const target = await this.memberRepo.findByCommunityAndUser(
        data.communityId,
        data.userId,
      );
      if (!target) {
        return ResponseBuilder.error(createNotFoundError("Member", "user"));
      }

      if (target.status === CommunityMemberStatus.BANNED) {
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

      this.logger.info("Member banned from community", {
        communityId: data.communityId,
        userId: data.userId,
        actorId: data.actorId,
      });

      return ResponseBuilder.success(
        { isMember: false, memberCount },
        "Member banned",
      );
    } catch (error) {
      this.logger.error("Ban member failed", error);
      return ResponseBuilder.error(createInternalError("Failed to ban member"));
    }
  }
}
