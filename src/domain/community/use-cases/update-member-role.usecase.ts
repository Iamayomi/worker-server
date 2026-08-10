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
import { CommunityMemberResponseData } from "../interface/community.interface";

export interface UpdateMemberRoleInput {
  communityId: string;
  userId: string;
  role: CommunityRole;
  actorId: string;
  roles?: string[];
}

@Injectable()
export class UpdateMemberRoleUseCase {
  private readonly logger = new StructuredLogger(UpdateMemberRoleUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: UpdateMemberRoleInput,
  ): Promise<IApiResponse<CommunityMemberResponseData>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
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
              "Only community admins can change member roles",
            ),
          );
        }
      }

      if (community.snapshotProps().owner_id === data.userId) {
        return ResponseBuilder.error(
          createBadRequestError("The community owner role cannot be changed"),
        );
      }

      const target = await this.memberRepo.findByCommunityAndUser(
        data.communityId,
        data.userId,
      );
      if (!target) {
        return ResponseBuilder.error(createNotFoundError("Member", "user"));
      }

      const updated = await this.memberRepo.saveDomain(
        target.update({ role: data.role }),
      );

      this.logger.info("Member role updated", {
        communityId: data.communityId,
        userId: data.userId,
        role: data.role,
      });

      return ResponseBuilder.success(
        { member: updated.toData() },
        "Member role updated",
      );
    } catch (error) {
      this.logger.error("Update member role failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to update member role"),
      );
    }
  }
}
