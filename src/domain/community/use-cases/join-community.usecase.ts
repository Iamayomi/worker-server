import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { CommunityRole } from "@/infrastructure/database/community/community-member.entity";
import { JoinCommunityData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder, createNotFoundError, createForbiddenError } from "@/common/responses";

interface JoinCommunityInput {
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

  async execute(data: JoinCommunityInput): Promise<IApiResponse<JoinCommunityData>> {
    try {
      const entity = await this.communityRepo.findById(data.communityId);
      if (!entity) return ResponseBuilder.error(createNotFoundError("Community", "id"));
      const community = this.communityRepo.toDomain(entity);
      if (!community.isPublic) return ResponseBuilder.error(createForbiddenError("Community is not public"));

      const existing = await this.memberRepo.findByUserIdAndCommunityId(data.userId, data.communityId);
      if (existing) return ResponseBuilder.success({ success: true }, "Already a member");

      await this.memberRepo.create({
        communityId: data.communityId,
        userId: data.userId,
        role: CommunityRole.MEMBER,
      });
      return ResponseBuilder.success({ success: true }, "Joined community successfully");
    } catch (error) {
      this.logger.error("Failed to join community", { error: error instanceof Error ? error.message : "Unknown error" });
      return ResponseBuilder.error("Failed to join community");
    }
  }
}
