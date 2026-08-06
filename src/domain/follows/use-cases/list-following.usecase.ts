import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { FollowRepository } from "@/infrastructure/database/follows/follow.repository";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ListFollowsData } from "../interface/follows.interface";

interface ListFollowingInput {
  userId: string;
  page: number;
  limit: number;
}

@Injectable()
export class ListFollowingUseCase {
  private readonly logger = new StructuredLogger(ListFollowingUseCase.name);

  constructor(private readonly followRepo: FollowRepository) {}

  async execute(
    data: ListFollowingInput,
  ): Promise<IApiResponse<ListFollowsData>> {
    try {
      const page = Math.max(1, data.page);
      const limit = Math.min(100, Math.max(1, data.limit));

      const { follows, total } = await this.followRepo.listFollowing(
        data.userId,
        page,
        limit,
      );

      return ResponseBuilder.success({
        follows,
        pagination: buildPaginationMeta(total, page, limit),
      });
    } catch (error) {
      this.logger.error("List following failed", error);
      return ResponseBuilder.error(createNotFoundError("User", "id"));
    }
  }
}
