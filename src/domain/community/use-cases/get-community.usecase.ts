import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { CommunityMemberRepository } from "@/infrastructure/database/community/community-member.repository";
import { GetCommunityData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";

interface GetCommunityInput {
  id: string;
}

@Injectable()
export class GetCommunityUseCase {
  private readonly logger = new StructuredLogger(GetCommunityUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly memberRepo: CommunityMemberRepository,
  ) {}

  async execute(data: GetCommunityInput): Promise<IApiResponse<GetCommunityData>> {
    try {
      const entity = await this.communityRepo.findById(data.id);
      if (!entity) return ResponseBuilder.error(createNotFoundError("Community", "id"));
      const community = this.communityRepo.toDomain(entity);
      const result = community.toJSON();
      result.memberCount = await this.memberRepo.countByCommunityId(data.id);
      return ResponseBuilder.success(result, "Community retrieved successfully");
    } catch (error) {
      this.logger.error("Failed to get community", { error: error instanceof Error ? error.message : "Unknown error" });
      return ResponseBuilder.error("Failed to get community");
    }
  }
}
