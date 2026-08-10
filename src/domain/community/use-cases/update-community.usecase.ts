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
  CommunityRole,
  CommunityVisibility,
  CommunityPostPolicy,
  UserRole,
  CommunityMemberStatus,
} from "@/common";
import { CommunityResponseData } from "../interface/community.interface";
import { Community as DomainCommunity } from "../entities/community.entity";

export interface UpdateCommunityInput {
  communityId: string;
  name?: string;
  description?: string;
  coverImage?: string;
  visibility?: CommunityVisibility;
  postPolicy?: CommunityPostPolicy;
  actorId: string;
  roles?: string[];
}

@Injectable()
export class UpdateCommunityUseCase {
  private readonly logger = new StructuredLogger(UpdateCommunityUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: UpdateCommunityInput,
  ): Promise<IApiResponse<CommunityResponseData>> {
    try {
      const community = await this.communityRepo.findByIdDomain(
        data.communityId,
      );
      if (!community) {
        return ResponseBuilder.error(createNotFoundError("Community", "id"));
      }

      const canManage = await this.canManage(community, data);
      if (!canManage) {
        return ResponseBuilder.error(
          createPermissionDeniedError(
            "Only the owner or a community admin can update this community",
          ),
        );
      }

      const props = community.snapshotProps();

      if (data.name && data.name.trim() !== props.name) {
        const existing = await this.communityRepo.findByName(data.name.trim());
        if (existing && existing.id !== community.id) {
          return ResponseBuilder.error(
            createPermissionDeniedError(
              "A community with this name already exists",
            ),
          );
        }
      }

      const updated = community.update({
        name: data.name?.trim() ?? props.name,
        description:
          data.description !== undefined ? data.description : props.description,
        cover_image:
          data.coverImage !== undefined ? data.coverImage : props.cover_image,
        visibility: data.visibility ?? props.visibility,
        post_policy: data.postPolicy ?? props.post_policy,
      });

      const saved = await this.communityRepo.saveDomain(updated);

      this.logger.info("Community updated", { communityId: saved.id });

      return ResponseBuilder.success(
        { community: saved.toData() },
        "Community updated",
      );
    } catch (error) {
      this.logger.error("Update community failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to update community"),
      );
    }
  }

  private async canManage(
    community: DomainCommunity,
    data: UpdateCommunityInput,
  ): Promise<boolean> {
    const isStaff =
      data.roles?.includes(UserRole.SUPER_ADMIN) ||
      data.roles?.includes(UserRole.ADMIN) ||
      false;
    if (isStaff) return true;

    const props = community.snapshotProps();
    if (props.owner_id === data.actorId) return true;

    const membership = await this.memberRepo.findByCommunityAndUser(
      props.id,
      data.actorId,
    );
    return (
      membership?.status === CommunityMemberStatus.ACTIVE &&
      membership.role === CommunityRole.ADMIN
    );
  }
}
