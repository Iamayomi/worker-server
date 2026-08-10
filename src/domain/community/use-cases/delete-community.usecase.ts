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
import { UserRole, CommunityStatus } from "@/common";

export interface DeleteCommunityInput {
  communityId: string;
  actorId: string;
  roles?: string[];
}

@Injectable()
export class DeleteCommunityUseCase {
  private readonly logger = new StructuredLogger(DeleteCommunityUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: DeleteCommunityInput,
  ): Promise<IApiResponse<{ message: string }>> {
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
      const isOwner = community.snapshotProps().owner_id === data.actorId;

      if (!isOwner && !isStaff) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "Only the owner or an admin can delete this community",
          ),
        );
      }

      if (isOwner && !isStaff) {
        await this.communityRepo.updateById(data.communityId, {
          status: CommunityStatus.CLOSED,
        });
      }

      await this.communityRepo.softDeleteById(data.communityId);
      await this.memberRepo.deleteMany({
        community_id: data.communityId,
      });

      this.logger.info("Community deleted", { communityId: data.communityId });

      return ResponseBuilder.success(
        { message: "Community deleted" },
        "Community deleted",
      );
    } catch (error) {
      this.logger.error("Delete community failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to delete community"),
      );
    }
  }
}
