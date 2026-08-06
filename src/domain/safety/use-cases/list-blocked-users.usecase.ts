import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserBlockRepository } from "@/infrastructure/database/safety/user-block.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { ListBlockedUsersData } from "../interface/safety.interface";

interface ListBlockedUsersInput {
  userId: string;
  page: number;
  limit: number;
}

@Injectable()
export class ListBlockedUsersUseCase {
  private readonly logger = new StructuredLogger(ListBlockedUsersUseCase.name);

  constructor(private readonly blockRepo: UserBlockRepository) {}

  async execute(
    data: ListBlockedUsersInput,
  ): Promise<IApiResponse<ListBlockedUsersData>> {
    try {
      const { blocks, total } = await this.blockRepo.listBlockedByUser(
        data.userId,
        data.page,
        data.limit,
      );

      return ResponseBuilder.success({
        blocks,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("List blocked users failed", error);
      return ResponseBuilder.internalError("Failed to list blocked users");
    }
  }
}
