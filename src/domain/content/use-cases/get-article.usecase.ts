import { Injectable } from "@nestjs/common";
import { ContentStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ArticleRepository } from "@/infrastructure/database/content/article.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ArticleData } from "../interface/article.interface";

export interface GetArticleInput {
  slug: string;
}

@Injectable()
export class GetArticleUseCase {
  private readonly logger = new StructuredLogger(GetArticleUseCase.name);

  constructor(private readonly articleRepo: ArticleRepository) {}

  async execute(data: GetArticleInput): Promise<IApiResponse<ArticleData>> {
    try {
      const entity = await this.articleRepo.findBySlug(data.slug);
      if (
        !entity ||
        entity.deleted_at ||
        entity.status !== ContentStatus.PUBLISHED
      ) {
        return ResponseBuilder.error(createNotFoundError("Article", "slug"));
      }

      return ResponseBuilder.success(
        this.articleRepo.toDomain(entity).toJSON(),
        "Article retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get article failed", error);
      return ResponseBuilder.internalError("Failed to retrieve article");
    }
  }
}
