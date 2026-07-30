import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityRole } from "@/infrastructure/database/community/community-member.entity";
import { UpdateCommunityData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder, createNotFoundError, createForbiddenError } from "@/common/responses";

interface UpdateCommunityInput {
  id: string;
  userId: string;
  name?: string;
  description?: string;
  coverImage?: string;
  isPublic?: boolean;
}

@Injectable()
export class UpdateCommunityUseCase {
  private readonly logger = new StructuredLogger(UpdateCommunityUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(data: UpdateCommunityInput): Promise<IApiResponse<UpdateCommunityData>> {
    try {
      const entity = await this.communityRepo.findById(data.id);
      if (!entity) return ResponseBuilder.error(createNotFoundError("Community", "id"));

      const membership = await this.memberRepo.findByUserIdAndCommunityId(data.userId, data.id);
      if (!membership || membership.role !== CommunityRole.ADMIN) {
        return ResponseBuilder.error(createForbiddenError("Only community admins can update"));
      }

      const community = this.communityRepo.toDomain(entity).update({ name: data.name, description: data.description, cover_image: data.coverImage, is_public: data.isPublic });
      const saved = await this.communityRepo.update(data.id, community.snapshot());
      return ResponseBuilder.success(this.communityRepo.toDomain(saved).toJSON(), "Community updated successfully");
    } catch (error) {
      this.logger.error("Failed to update community", { error: error instanceof Error ? error.message : "Unknown error" });
      return ResponseBuilder.error("Failed to update community");
    }
  }
}
