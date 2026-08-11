import { Injectable } from "@nestjs/common";
import { ContentStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ArticleRepository } from "@/infrastructure/database/content/article.repository";
import {
  ResponseBuilder,
  createNotFoundError,
  createAlreadyExistsError,
} from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ArticleData } from "../interface/article.interface";
import { UpdateArticleDto } from "@/presentation/content/dto/article.dto";
import { slugify } from "./create-article.usecase";

export interface UpdateArticleInput extends UpdateArticleDto {
  id: string;
}

@Injectable()
export class UpdateArticleUseCase {
  private readonly logger = new StructuredLogger(UpdateArticleUseCase.name);

  constructor(private readonly articleRepo: ArticleRepository) {}

  async execute(data: UpdateArticleInput): Promise<IApiResponse<ArticleData>> {
    try {
      const existing = await this.articleRepo.findById(data.id);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Article", "id"));
      }

      const entity = this.articleRepo.toDomain(existing);

      if (data.slug) {
        const newSlug = slugify(data.slug);
        const duplicate = await this.articleRepo.findBySlugExcluding(
          newSlug,
          data.id,
        );
        if (duplicate) {
          return ResponseBuilder.error(
            createAlreadyExistsError(
              "Article",
              "slug",
              "An article with this slug already exists.",
            ),
          );
        }
      }

      const patch: Record<string, unknown> = {};
      if (data.title !== undefined) patch.title = data.title;
      if (data.slug !== undefined) patch.slug = slugify(data.slug);
      if (data.excerpt !== undefined) patch.excerpt = data.excerpt;
      if (data.content !== undefined) patch.content = data.content;
      if (data.coverImage !== undefined) patch.cover_image = data.coverImage;
      if (data.category !== undefined) patch.category = data.category;
      if (data.tags !== undefined) patch.tags = data.tags;

      const currentStatus = entity.status;
      if (data.status !== undefined) {
        patch.status = data.status;
        if (
          data.status === ContentStatus.PUBLISHED &&
          currentStatus !== ContentStatus.PUBLISHED
        ) {
          patch.published_at = new Date();
        }
      }

      const updated = entity.update(patch);
      const saved = await this.articleRepo.save(updated);

      this.logger.info("Article updated", { articleId: saved.id });

      return ResponseBuilder.success(
        saved.toJSON(),
        "Article updated successfully",
      );
    } catch (error) {
      this.logger.error("Update article failed", error);
      return ResponseBuilder.internalError("Failed to update article");
    }
  }
}
