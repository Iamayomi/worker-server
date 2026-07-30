import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { ListCommunitiesData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder } from "@/common/responses";

@Injectable()
export class ListCommunitiesUseCase {
  private readonly logger = new StructuredLogger(ListCommunitiesUseCase.name);

  constructor(
    private readonly communityRepo: CommunityRepository,
  ) {}

  async execute(): Promise<IApiResponse<ListCommunitiesData>> {
    try {
      const communities = await this.communityRepo.findAllPublic();
      return ResponseBuilder.success(
        communities,
        "Communities retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Failed to list communities", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return ResponseBuilder.error("Failed to list communities");
    }
  }
}
