import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import {
  ResponseBuilder,
  createAlreadyExistsError,
  createInternalError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import {
  CommunityRole,
  CommunityStatus,
  CommunityVisibility,
  CommunityPostPolicy,
  CommunityMemberStatus,
} from "@/common";
import { Community } from "../entities/community.entity";
import { CommunityMember } from "../entities/community-member.entity";
import { CommunityResponseData } from "../interface/community.interface";

export interface CreateCommunityInput {
  name: string;
  description?: string;
  coverImage?: string;
  visibility?: CommunityVisibility;
  postPolicy?: CommunityPostPolicy;
  ownerId: string;
}

@Injectable()
export class CreateCommunityUseCase {
  private readonly logger = new StructuredLogger(CreateCommunityUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(
    data: CreateCommunityInput,
  ): Promise<IApiResponse<CommunityResponseData>> {
    try {
      const existing = await this.communityRepo.findByName(data.name.trim());
      if (existing) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Community",
            "name",
            "A community with this name already exists",
          ),
        );
      }

      const community = Community.create({
        name: data.name.trim(),
        description: data.description,
        cover_image: data.coverImage,
        visibility: data.visibility ?? CommunityVisibility.PUBLIC,
        post_policy: data.postPolicy ?? CommunityPostPolicy.MEMBERS_ONLY,
        status: CommunityStatus.ACTIVE,
        owner_id: data.ownerId,
      });

      const saved = await this.communityRepo.createFromDomain(community);

      await this.memberRepo.createFromDomain(
        CommunityMember.create({
          community_id: saved.id,
          user_id: data.ownerId,
          role: CommunityRole.ADMIN,
          status: CommunityMemberStatus.ACTIVE,
        }),
      );

      await this.communityRepo.incrementMemberCount(saved.id, 1);

      const dataOut = saved.update({ member_count: 1 }).toData();
      dataOut.isMember = true;
      dataOut.role = CommunityRole.ADMIN;

      this.logger.info("Community created", {
        communityId: saved.id,
        ownerId: data.ownerId,
      });

      return ResponseBuilder.success(
        { community: dataOut },
        "Community created",
      );
    } catch (error) {
      this.logger.error("Create community failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to create community"),
      );
    }
  }
}
