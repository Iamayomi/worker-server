import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/content/post.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { PostData } from "../interface/post.interface";

export interface GetPostByIdInput {
  id: string;
}

@Injectable()
export class GetPostByIdUseCase {
  private readonly logger = new StructuredLogger(GetPostByIdUseCase.name);

  constructor(private readonly postRepo: PostRepository) {}

  async execute(data: GetPostByIdInput): Promise<IApiResponse<PostData>> {
    try {
      const entity = await this.postRepo.findById(data.id);
      if (!entity || entity.deleted_at) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      return ResponseBuilder.success(
        this.postRepo.toDomain(entity).toJSON(),
        "Post retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get post by id failed", error);
      return ResponseBuilder.internalError("Failed to retrieve post");
    }
  }
}
