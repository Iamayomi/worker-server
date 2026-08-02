import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/content/post.repository";
import {
  ResponseBuilder,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface DeletePostInput {
  id: string;
}

@Injectable()
export class DeletePostUseCase {
  private readonly logger = new StructuredLogger(DeletePostUseCase.name);

  constructor(private readonly postRepo: PostRepository) {}

  async execute(
    data: DeletePostInput,
  ): Promise<IApiResponse<{ message: string }>> {
    try {
      const existing = await this.postRepo.findById(data.id);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      const deleted = await this.postRepo.softDelete(data.id);
      if (!deleted) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      this.logger.info("Post deleted", { postId: data.id });

      return ResponseBuilder.success(
        { message: "Post deleted successfully" },
        "Post deleted successfully",
      );
    } catch (error) {
      this.logger.error("Delete post failed", error);
      return ResponseBuilder.internalError("Failed to delete post");
    }
  }
}
