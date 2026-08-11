import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ArticleRepository } from "@/infrastructure/database/content/article.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { ArticleData } from "../interface/article.interface";

export interface GetArticleByIdInput {
  id: string;
}

@Injectable()
export class GetArticleByIdUseCase {
  private readonly logger = new StructuredLogger(GetArticleByIdUseCase.name);

  constructor(private readonly articleRepo: ArticleRepository) {}

  async execute(
    data: GetArticleByIdInput,
  ): Promise<IApiResponse<ArticleData>> {
    try {
      const entity = await this.articleRepo.findById(data.id);
      if (!entity || entity.deleted_at) {
        return ResponseBuilder.error(createNotFoundError("Article", "id"));
      }

      return ResponseBuilder.success(
        this.articleRepo.toDomain(entity).toJSON(),
        "Article retrieved successfully",
      );
    } catch (error) {
      this.logger.error("Get article by id failed", error);
      return ResponseBuilder.internalError("Failed to retrieve article");
    }
  }
}
