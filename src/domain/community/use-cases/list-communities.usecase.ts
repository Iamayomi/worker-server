import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { ResponseBuilder, createInternalError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListCommunitiesData } from "../interface/community.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

export interface ListCommunitiesInput {
  page: number;
  limit: number;
  search?: string;
  viewerId?: string;
  myOnly?: boolean;
}

@Injectable()
export class ListCommunitiesUseCase {
  private readonly logger = new StructuredLogger(ListCommunitiesUseCase.name);

  constructor(private readonly communityRepo: CommunityRepository) {}

  async execute(
    data: ListCommunitiesInput,
  ): Promise<IApiResponse<ListCommunitiesData>> {
    try {
      let communities;
      let total: number;

      if (data.myOnly && data.viewerId) {
        const result = await this.communityRepo.listMyJoined(
          data.viewerId,
          data.page,
          data.limit,
        );
        communities = result.communities;
        total = result.total;
      } else {
        const result = await this.communityRepo.listPublic(
          data.page,
          data.limit,
          data.search,
          data.viewerId,
        );
        communities = result.communities;
        total = result.total;
      }

      return ResponseBuilder.success({
        communities,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("List communities failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to list communities"),
      );
    }
  }
}
