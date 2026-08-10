import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import {
  ResponseBuilder,
  createInternalError,
  createNotFoundError,
  createPermissionDeniedError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  CommunityStatus,
  CommunityVisibility,
  CommunityMemberStatus,
  UserRole,
} from "@/common";
import { CommunityResponseData } from "../interface/community.interface";

export interface GetCommunityInput {
  communityId: string;
  viewerId?: string;
  roles?: string[];
}

@Injectable()
export class GetCommunityUseCase {
  private readonly logger = new StructuredLogger(GetCommunityUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: GetCommunityInput,
  ): Promise<IApiResponse<CommunityResponseData>> {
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

      if (
        community.status !== CommunityStatus.ACTIVE &&
        !isStaff &&
        community.snapshotProps().owner_id !== data.viewerId
      ) {
        return ResponseBuilder.error(
          createPermissionDeniedError("This community is not active"),
        );
      }

      const membership =
        data.viewerId != null
          ? await this.memberRepo.findByCommunityAndUser(
              community.id,
              data.viewerId,
            )
          : null;

      const isMember = membership?.status === CommunityMemberStatus.ACTIVE;

      if (
        community.snapshotProps().visibility === CommunityVisibility.PRIVATE &&
        !isMember &&
        !isStaff
      ) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "This is a private community. Join to view its contents",
          ),
        );
      }

      const dataOut = community.toData();
      dataOut.isMember = isMember;
      dataOut.role =
        membership?.status === CommunityMemberStatus.ACTIVE
          ? membership.role
          : undefined;

      return ResponseBuilder.success({ community: dataOut });
    } catch (error) {
      this.logger.error("Get community failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to get community"),
      );
    }
  }
}
