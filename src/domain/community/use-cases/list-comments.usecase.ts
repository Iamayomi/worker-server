import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { CommentRepository } from "@/infrastructure/database/community/comment.repository";
import { buildPaginationMeta } from "@/common/utils/query-builder.util";
import { ListCommentsData } from "../interfaces/community.interface";
import { IApiResponse } from "@/common/interface/response.interface";
import { ResponseBuilder } from "@/common/responses";

interface ListCommentsInput {
  postId: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class ListCommentsUseCase {
  private readonly logger = new StructuredLogger(ListCommentsUseCase.name);

  constructor(private readonly commentRepo: CommentRepository) {}

  async execute(data: ListCommentsInput): Promise<IApiResponse<ListCommentsData>> {
    try {
      const { items, total } = await this.commentRepo.findByPostId(data.postId, { page: data.page, limit: data.limit });
      return ResponseBuilder.success({ items, pagination: buildPaginationMeta(total, data.page || 1, data.limit || 20) }, "Comments retrieved successfully");
    } catch (error) {
      this.logger.error("Failed to list comments", { error: error instanceof Error ? error.message : "Unknown error" });
      return ResponseBuilder.error("Failed to list comments");
    }
  }
}
