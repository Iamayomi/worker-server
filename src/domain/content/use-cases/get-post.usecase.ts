import { Injectable } from "@nestjs/common";
import { PostStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/content/post.repository";
import {
  ResponseBuilder,
  createNotFoundError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { PostData } from "../interface/post.interface";

export interface GetPostInput {
  slug: string;
}

@Injectable()
export class GetPostUseCase {
  private readonly logger = new StructuredLogger(GetPostUseCase.name);

  constructor(private readonly postRepo: PostRepository) {}

  async execute(data: GetPostInput): Promise<IApiResponse<PostData>> {
    try {
      const entity = await this.postRepo.findBySlug(data.slug);
      if (
        !entity ||
        entity.deleted_at ||
        entity.status !== PostStatus.PUBLISHED
      ) {
        return ResponseBuilder.error(createNotFoundError("Post", "slug"));
      }

      return ResponseBuilder.success(
        this.postRepo.toDomain(entity).toJSON(),
        "Post retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get post failed", error);
      return ResponseBuilder.internalError("Failed to retrieve post");
    }
  }
}
