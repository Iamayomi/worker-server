import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { UserBlockRepository } from "@/infrastructure/database/safety/user-block.repository";
import { ResponseBuilder } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { ListAllBlocksData } from "../interface/safety.interface";

interface ListAllBlocksInput {
  blockerEmail?: string;
  blockedEmail?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ListAllBlocksUseCase {
  private readonly logger = new StructuredLogger(ListAllBlocksUseCase.name);

  constructor(private readonly blockRepo: UserBlockRepository) {}

  async execute(
    data: ListAllBlocksInput,
  ): Promise<IApiResponse<ListAllBlocksData>> {
    try {
      const { blocks, total } = await this.blockRepo.listAllPaginated(
        {
          blockerEmail: data.blockerEmail,
          blockedEmail: data.blockedEmail,
        },
        data.page,
        data.limit,
      );

      return ResponseBuilder.success({
        blocks,
        pagination: buildPaginationMeta(total, data.page, data.limit),
      });
    } catch (error) {
      this.logger.error("List all blocks failed", error);
      return ResponseBuilder.internalError("Failed to list blocks");
    }
  }
}
