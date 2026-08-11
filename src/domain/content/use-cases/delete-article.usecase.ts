import { Injectable } from "@nestjs/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ArticleRepository } from "@/infrastructure/database/content/article.repository";
import { ResponseBuilder, createNotFoundError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";

export interface DeleteArticleInput {
  id: string;
}

@Injectable()
export class DeleteArticleUseCase {
  private readonly logger = new StructuredLogger(DeleteArticleUseCase.name);

  constructor(private readonly articleRepo: ArticleRepository) {}

  async execute(
    data: DeleteArticleInput,
  ): Promise<IApiResponse<{ message: string }>> {
    try {
      const existing = await this.articleRepo.findById(data.id);
      if (!existing) {
        return ResponseBuilder.error(createNotFoundError("Article", "id"));
      }

      const deleted = await this.articleRepo.softDelete(data.id);
      if (!deleted) {
        return ResponseBuilder.error(createNotFoundError("Article", "id"));
      }

      this.logger.info("Article deleted", { articleId: data.id });

      return ResponseBuilder.success(
        { message: "Article deleted successfully" },
        "Article deleted successfully",
      );
    } catch (error) {
      this.logger.error("Delete article failed", error);
      return ResponseBuilder.internalError("Failed to delete article");
    }
  }
}
