import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FollowRepository } from "@/infrastructure/database/follows/follow.repository";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListFollowsData } from "../interface/follows.interface";

interface ListFollowersInput {
  userId: string;
  page: number;
  limit: number;
}

@Injectable()
export class ListFollowersUseCase {
  private readonly logger = new StructuredLogger(ListFollowersUseCase.name);

  constructor(private readonly followRepo: FollowRepository) {}

  async execute(
    data: ListFollowersInput,
  ): Promise<IApiResponse<ListFollowsData>> {
    try {
      const page = Math.max(1, data.page);
      const limit = Math.min(100, Math.max(1, data.limit));

      const { follows, total } = await this.followRepo.listFollowers(
        data.userId,
        page,
        limit,
      );

      return ResponseBuilder.success({
        follows,
        pagination: buildPaginationMeta(total, page, limit),
      });
    } catch (error) {
      this.logger.error("List followers failed", error);
      return ResponseBuilder.error(createNotFoundError("User", "id"));
    }
  }
}
