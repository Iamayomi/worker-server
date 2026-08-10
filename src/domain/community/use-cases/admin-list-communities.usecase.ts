import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommunityRepository } from "@/infrastructure/database/community/community.repository";
import { ResponseBuilder, createInternalError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { CommunityStatus } from "@/common";
import { ListCommunitiesData } from "../interface/community.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";

export interface AdminListCommunitiesInput {
  page: number;
  limit: number;
  search?: string;
  status?: CommunityStatus;
}

@Injectable()
export class AdminListCommunitiesUseCase {
  private readonly logger = new StructuredLogger(
    AdminListCommunitiesUseCase.name,
  );

  constructor(private readonly communityRepo: CommunityRepository) {}

  async execute(
    data: AdminListCommunitiesInput,
  ): Promise<IApiResponse<ListCommunitiesData>> {
    try {
      const { communities, total } = await this.communityRepo.listAllAdmin(
        data.page,
        data.limit,
        data.search,
        data.status,
      );

      return ResponseBuilder.success({
        communities,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("Admin list communities failed", error);
      return ResponseBuilder.error(
        createInternalError("Failed to list communities"),
      );
    }
  }
}
