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
import { CommunityRole, CommunityMemberStatus } from "@/common";
import { CommunityResponseData } from "../interface/community.interface";

export interface AdminTransferOwnershipInput {
  communityId: string;
  newOwnerId: string;
}

@Injectable()
export class AdminTransferOwnershipUseCase {
  private readonly logger = new StructuredLogger(
    AdminTransferOwnershipUseCase.name,
  );

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: AdminTransferOwnershipInput,
  ): Promise<IApiResponse<CommunityResponseData>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      const currentOwnerId = community.snapshotProps().owner_id;
      if (currentOwnerId === data.newOwnerId) {
        return ResponseBuilder.error(
          createBadRequestError("This user already owns the community"),
        );
      }

      const newOwner = await this.memberRepo.findByCommunityAndUser(
        data.communityId,
        data.newOwnerId,
      );
      if (!newOwner || newOwner.status !== CommunityMemberStatus.ACTIVE) {
        return ResponseBuilder.error(
          createBadRequestError("The new owner must be an active member"),
        );
      }

      const updated = await this.communityRepo.saveDomain(
        community.update({ owner_id: data.newOwnerId }),
      );

      await this.memberRepo.saveDomain(
        newOwner.update({ role: CommunityRole.ADMIN }),
      );

      const oldOwner = await this.memberRepo.findByCommunityAndUser(
        data.communityId,
        currentOwnerId,
      );
      if (oldOwner) {
        await this.memberRepo.saveDomain(
          oldOwner.update({ role: CommunityRole.MEMBER }),
        );
      }

      this.logger.info("Community ownership transferred by admin", {
        communityId: data.communityId,
        newOwnerId: data.newOwnerId,
      });

      return ResponseBuilder.success(
        { community: updated.toData() },
        "Ownership transferred",
      );
    } catch (error) {
      this.logger.error("Admin transfer ownership failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to transfer ownership"),
      );
    }
  }
}
