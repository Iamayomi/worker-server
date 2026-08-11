import { Injectable } from "@nestjs/common";
import { ContentStatus } from "@/common";
import { StructuredLogger } from "@/common/logging/structured-logger";
import { ArticleRepository } from "@/infrastructure/database/content/article.repository";
import { ResponseBuilder, createAlreadyExistsError } from "@/common/responses";
import { IApiResponse } from "@/common/interface/response.interface";
import { Article } from "../entities/article.entity";
import { ArticleData } from "../interface/article.interface";
import { CreateArticleDto } from "@/presentation/content/dto/article.dto";

export interface CreateArticleInput extends CreateArticleDto {
  authorId?: string;
}

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 200);
}

@Injectable()
export class CreateArticleUseCase {
  private readonly logger = new StructuredLogger(CreateArticleUseCase.name);

  constructor(private readonly articleRepo: ArticleRepository) {}

  async execute(data: CreateArticleInput): Promise<IApiResponse<ArticleData>> {
    try {
      const slug = (data.slug && data.slug.trim()) || slugify(data.title || "");

      if (!slug) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Article",
            "slug",
            "A valid slug is required",
          ),
        );
      }

      const existing = await this.articleRepo.findBySlug(slug);
      if (existing) {
        return ResponseBuilder.error(
          createAlreadyExistsError(
            "Article",
            "slug",
            "An article with this slug already exists. Choose a different title or slug.",
          ),
        );
      }

      const status = data.status ?? ContentStatus.DRAFT;
      const publishedAt =
        status === ContentStatus.PUBLISHED ? new Date() : undefined;

      const entity = Article.create({
        title: data.title,
        slug,
        excerpt: data.excerpt,
        content: data.content,
        cover_image: data.coverImage,
        category: data.category,
        tags: data.tags ?? [],
        status,
        author_id: data.authorId,
        published_at: publishedAt,
      });

      const props = entity.snapshot();
      const saved = await this.articleRepo.create({
        title: props.title,
        slug: props.slug,
        excerpt: props.excerpt,
        content: props.content,
        cover_image: props.cover_image,
        category: props.category,
        tags: props.tags,
        status: props.status,
        author_id: props.author_id,
        published_at: props.published_at,
      });

      this.logger.info("Article created", { articleId: saved.id, slug });

      return ResponseBuilder.success(
        this.articleRepo.toDomain(saved).toJSON(),
        "Article created successfully",
      );
    } catch (error) {
      this.logger.error("Create article failed", error);
      return ResponseBuilder.internalError("Failed to create article");
    }
  }
}
