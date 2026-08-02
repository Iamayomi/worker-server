import { Injectable } from "@nestjs/common";
import { PostStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { PostRepository } from "@/infrastructure/database/content/post.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createAlreadyExistsError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { PostData } from "../interface/post.interface";
import { UpdatePostDto } from "@/presentation/content/dto/post.dto";
import { slugify } from "./create-post.usecase";

export interface UpdatePostInput extends UpdatePostDto {
  id: string;
}

@Injectable()
export class UpdatePostUseCase {
  private readonly logger = new StructuredLogger(UpdatePostUseCase.name);

  constructor(private readonly postRepo: PostRepository) {}

  async execute(data: UpdatePostInput): Promise<IApiResponse<PostData>> {
    try {
      const existing = await this.postRepo.findById(data.id);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Post", "id"));
      }

      const entity = this.postRepo.toDomain(existing);

      if (data.slug) {
        const newSlug = slugify(data.slug);
        const duplicate = await this.postRepo.findBySlugExcluding(
          newSlug,
          data.id,
        );
        if (duplicate) {
          return ResponseBuilder.error(
            createAlreadyExistsError(
              "Post",
              "slug",
              "A post with this slug already exists.",
            ),
          );
        }
      }

      const patch: Record<string, unknown> = {};
      if (data.title !== undefined) patch.title = data.title;
      if (data.slug !== undefined) patch.slug = slugify(data.slug);
      if (data.excerpt !== undefined) patch.excerpt = data.excerpt;
      if (data.content !== undefined) patch.content = data.content;
      if (data.coverImage !== undefined)
        patch.cover_image = data.coverImage;
      if (data.category !== undefined) patch.category = data.category;
      if (data.tags !== undefined) patch.tags = data.tags;

      const currentStatus = entity.status;
      if (data.status !== undefined) {
        patch.status = data.status;
        if (
          data.status === PostStatus.PUBLISHED &&
          currentStatus !== PostStatus.PUBLISHED
        ) {
          patch.published_at = new Date();
        }
      }

      const updated = entity.update(patch);
      const saved = await this.postRepo.save(updated);

      this.logger.info("Post updated", { postId: saved.id });

      return ResponseBuilder.success(
        saved.toJSON(),
        "Post updated successfully",
      );
    } catch (error) {
      this.logger.error("Update post failed", error);
      return ResponseBuilder.internalError("Failed to update post");
    }
  }
}
