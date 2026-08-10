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

export interface RemoveMemberInput {
  communityId: string;
  userId: string;
  actorId: string;
  roles?: string[];
}

@Injectable()
export class RemoveMemberUseCase {
  private readonly logger = new StructuredLogger(RemoveMemberUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: RemoveMemberInput,
  ): Promise<IApiResponse<{ message: string }>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      if (community.snapshotProps().owner_id === data.userId) {
        return ResponseBuilder.error(
          createBadRequestError("The community owner cannot be removed"),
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
              "Only community admins can remove members",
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

      await this.memberRepo.removeByCommunityAndUser(
        data.communityId,
        data.userId,
      );
      await this.communityRepo.incrementMemberCount(data.communityId, -1);

      this.logger.info("Member removed from community", {
        communityId: data.communityId,
        userId: data.userId,
        actorId: data.actorId,
      });

      return ResponseBuilder.success(
        { message: "Member removed" },
        "Member removed",
      );
    } catch (error) {
      this.logger.error("Remove member failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to remove member"),
      );
    }
  }
}
